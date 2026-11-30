package com.example.bookstore.service;

import com.example.bookstore.dto.CheckoutRequest;
import com.example.bookstore.model.*;
import com.example.bookstore.repository.*;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.*;

@Service
public class OrderService {

    private final BookRepository bookRepository;
    private final OrderRepository orderRepository;
    private final OrderDetailRepository orderDetailRepository;
    private final ShipmentRepository shipmentRepository;
    private final DigitalLibraryRepository digitalLibraryRepository;
    private final UserRepository userRepository;

    public OrderService(BookRepository bookRepository,
                        OrderRepository orderRepository,
                        OrderDetailRepository orderDetailRepository,
                        ShipmentRepository shipmentRepository,
                        DigitalLibraryRepository digitalLibraryRepository,
                        UserRepository userRepository) {
        this.bookRepository = bookRepository;
        this.orderRepository = orderRepository;
        this.orderDetailRepository = orderDetailRepository;
        this.shipmentRepository = shipmentRepository;
        this.digitalLibraryRepository = digitalLibraryRepository;
        this.userRepository = userRepository;
    }

    private String generateId(String prefix) {
        return prefix + "-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase();
    }

    // Mua nhanh 1 cuốn sách
    @Transactional
    public Order placeOrder(Long customerId, String bookId, int quantity, String shippingAddress) {
        if (!userRepository.existsById(customerId)) {
            throw new RuntimeException("Không tìm thấy khách hàng có mã: " + customerId);
        }
        if (quantity <= 0) {
            throw new RuntimeException("Số lượng phải lớn hơn 0!");
        }
        Book book = bookRepository.findById(bookId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy sách có mã: " + bookId));

        if (!book.isAvailable(quantity)) {
            throw new RuntimeException("Sách '" + book.getTitle() + "' không đủ số lượng trong kho!");
        }

        BigDecimal shippingFee = book.calculateShippingFee(quantity);
        BigDecimal bookTotal = book.getPrice().multiply(BigDecimal.valueOf(quantity));
        BigDecimal totalAmount = bookTotal.add(shippingFee);

        Order order = new Order();
        order.setOrderId(generateId("ORD"));
        order.setCustomerId(customerId);
        order.setShippingFee(shippingFee);
        order.setTotalAmount(totalAmount);
        order.setCreatedAt(LocalDateTime.now());

        if (book instanceof PhysicalBook) {
            if (shippingAddress == null || shippingAddress.isBlank()) {
                throw new RuntimeException("Mua sách giấy bắt buộc phải nhập địa chỉ giao hàng!");
            }
            order.setShippingAddress(shippingAddress.trim());
            order.setStatus("PAID_PROCESSING");
        } else {
            order.setShippingAddress(null);
            order.setStatus("COMPLETED");
        }

        orderRepository.save(order);

        OrderDetail detail = new OrderDetail();
        detail.setDetailId(generateId("DTL"));
        detail.setOrderId(order.getOrderId());
        detail.setBookId(book.getBookId());
        detail.setQuantity(quantity);
        detail.setUnitPrice(book.getPrice());
        orderDetailRepository.save(detail);

        if (book instanceof PhysicalBook physicalBook) {
            physicalBook.setStockQuantity(physicalBook.getStockQuantity() - quantity);
            bookRepository.save(physicalBook);

            Shipment shipment = new Shipment();
            shipment.setShipmentId(generateId("SHP"));
            shipment.setOrderId(order.getOrderId());
            shipment.setShipmentAddress(shippingAddress.trim());
            shipment.setTrackingCode(generateId("TRK"));
            shipment.setStatus("WAITING_CONFIRM");
            shipmentRepository.save(shipment);

        } else if (book instanceof EBook) {
            unlockEbookIfNeeded(customerId, bookId);
        }

        return order;
    }

    // Thanh toán giỏ hàng nhiều cuốn (kết hợp cả sách giấy & E-book trong 1 đơn)
    @Transactional
    public Map<String, Object> checkout(CheckoutRequest request) {
        if (request.getCustomerId() == null || !userRepository.existsById(request.getCustomerId())) {
            throw new RuntimeException("Khách hàng không hợp lệ!");
        }
        if (request.getItems() == null || request.getItems().isEmpty()) {
            throw new RuntimeException("Giỏ hàng đang trống!");
        }

        // Gộp số lượng nếu giỏ hàng gửi trùng mã sách
        Map<String, Integer> mergedItems = new LinkedHashMap<>();
        for (CheckoutRequest.CartItemRequest item : request.getItems()) {
            if (item.getBookId() == null || item.getBookId().isBlank() || item.getQuantity() <= 0) {
                throw new RuntimeException("Sản phẩm hoặc số lượng trong giỏ không hợp lệ!");
            }
            mergedItems.merge(item.getBookId().trim(), item.getQuantity(), Integer::sum);
        }

        BigDecimal bookTotal = BigDecimal.ZERO;
        BigDecimal totalShippingFee = BigDecimal.ZERO;
        boolean hasPhysicalBook = false;
        Map<String, Book> loadedBooks = new LinkedHashMap<>();

        for (Map.Entry<String, Integer> entry : mergedItems.entrySet()) {
            String bookId = entry.getKey();
            int qty = entry.getValue();

            Book book = bookRepository.findById(bookId)
                    .orElseThrow(() -> new RuntimeException("Không tìm thấy sách có mã: " + bookId));
            if (!book.isAvailable(qty)) {
                throw new RuntimeException("Sách '" + book.getTitle() + "' không đủ số lượng trong kho!");
            }

            loadedBooks.put(bookId, book);
            bookTotal = bookTotal.add(book.getPrice().multiply(BigDecimal.valueOf(qty)));
            totalShippingFee = totalShippingFee.add(book.calculateShippingFee(qty));
            if (book instanceof PhysicalBook) {
                hasPhysicalBook = true;
            }
        }

        if (hasPhysicalBook && (request.getShippingAddress() == null || request.getShippingAddress().isBlank())) {
            throw new RuntimeException("Giỏ hàng có sách giấy, bắt buộc phải nhập địa chỉ giao hàng!");
        }

        Order order = new Order();
        order.setOrderId(generateId("ORD"));
        order.setCustomerId(request.getCustomerId());
        order.setShippingFee(totalShippingFee);
        order.setTotalAmount(bookTotal.add(totalShippingFee));
        order.setCreatedAt(LocalDateTime.now());
        order.setShippingAddress(hasPhysicalBook ? request.getShippingAddress().trim() : null);
        order.setStatus(hasPhysicalBook ? "PAID_PROCESSING" : "COMPLETED");
        orderRepository.save(order);

        for (Map.Entry<String, Integer> entry : mergedItems.entrySet()) {
            String bookId = entry.getKey();
            int qty = entry.getValue();
            Book book = loadedBooks.get(bookId);

            OrderDetail detail = new OrderDetail();
            detail.setDetailId(generateId("DTL"));
            detail.setOrderId(order.getOrderId());
            detail.setBookId(bookId);
            detail.setQuantity(qty);
            detail.setUnitPrice(book.getPrice());
            orderDetailRepository.save(detail);

            if (book instanceof PhysicalBook physicalBook) {
                physicalBook.setStockQuantity(physicalBook.getStockQuantity() - qty);
                bookRepository.save(physicalBook);
            } else if (book instanceof EBook) {
                unlockEbookIfNeeded(request.getCustomerId(), bookId);
            }
        }

        if (hasPhysicalBook) {
            Shipment shipment = new Shipment();
            shipment.setShipmentId(generateId("SHP"));
            shipment.setOrderId(order.getOrderId());
            shipment.setShipmentAddress(request.getShippingAddress().trim());
            shipment.setTrackingCode(generateId("TRK"));
            shipment.setStatus("WAITING_CONFIRM");
            shipmentRepository.save(shipment);
        }

        return getOrderDetails(order.getOrderId());
    }

    private void unlockEbookIfNeeded(Long customerId, String bookId) {
        if (!digitalLibraryRepository.existsByCustomerIdAndEbookId(customerId, bookId)) {
            DigitalLibrary library = new DigitalLibrary();
            library.setCustomerId(customerId);
            library.setEbookId(bookId);
            library.setUnlockedAt(LocalDateTime.now());
            digitalLibraryRepository.save(library);
        }
    }

    public List<Order> getAllOrders() {
        return orderRepository.findAll();
    }

    public List<Order> getOrdersByCustomer(Long customerId) {
        return orderRepository.findByCustomerIdOrderByCreatedAtDesc(customerId);
    }

    // Xem chi tiết 1 đơn hàng kèm danh sách sách đã mua & phiếu giao hàng
    public Map<String, Object> getOrderDetails(String orderId) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy đơn hàng: " + orderId));

        List<OrderDetail> rawDetails = orderDetailRepository.findByOrderId(orderId);
        List<Object> itemViews = new ArrayList<>();

        for (OrderDetail detail : rawDetails) {
            Map<String, Object> itemMap = new LinkedHashMap<>();
            itemMap.put("detailId", detail.getDetailId());
            itemMap.put("bookId", detail.getBookId());
            itemMap.put("quantity", detail.getQuantity());
            itemMap.put("unitPrice", detail.getUnitPrice());
            itemMap.put("subtotal", detail.getUnitPrice().multiply(BigDecimal.valueOf(detail.getQuantity())));

            bookRepository.findById(detail.getBookId()).ifPresent(book -> {
                itemMap.put("title", book.getTitle());
                itemMap.put("author", book.getAuthor());
                itemMap.put("bookType", (book instanceof PhysicalBook) ? "PHYSICAL" : "EBOOK");
            });
            itemViews.add(itemMap);
        }

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("order", order);
        result.put("items", itemViews);
        result.put("shipment", shipmentRepository.findByOrderId(orderId).orElse(null));
        return result;
    }

    public List<Book> getCustomerEbooks(Long customerId) {
        List<String> ebookIds = digitalLibraryRepository.findByCustomerId(customerId)
                .stream()
                .map(DigitalLibrary::getEbookId)
                .toList();
        return bookRepository.findAllById(ebookIds);
    }

    // Mở đọc / lấy link tải E-book (chỉ cho phép khách đã mua)
    public Map<String, Object> readEbook(Long customerId, String bookId) {
        Book book = bookRepository.findById(bookId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy sách: " + bookId));

        if (!(book instanceof EBook ebook)) {
            throw new RuntimeException("Sách '" + book.getTitle() + "' là sách giấy, không có bản đọc trực tuyến!");
        }

        boolean owned = digitalLibraryRepository.existsByCustomerIdAndEbookId(customerId, bookId);
        if (!owned) {
            throw new ResponseStatusException(
                    HttpStatus.FORBIDDEN,
                    "Bạn chưa mua E-book này nên không có quyền đọc hoặc tải xuống!"
            );
        }

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("message", "Mở khóa đọc E-book thành công!");
        response.put("ebook", ebook);
        response.put("downloadUrl", "/files/" + ebook.getStoragePath());
        return response;
    }

    @Transactional
    public Order cancelOrder(String orderId) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy đơn hàng: " + orderId));

        if ("CANCELLED".equals(order.getStatus())) {
            throw new RuntimeException("Đơn hàng này đã bị hủy trước đó!");
        }
        if ("COMPLETED".equals(order.getStatus())) {
            throw new RuntimeException("Không thể hủy đơn hàng đã hoàn tất hoặc E-book đã mở khóa!");
        }

        shipmentRepository.findByOrderId(orderId).ifPresent(shipment -> {
            if (!"WAITING_CONFIRM".equals(shipment.getStatus())) {
                throw new RuntimeException("Đơn hàng đang giao hoặc đã giao, không thể hủy!");
            }
            shipmentRepository.delete(shipment);
        });

        List<OrderDetail> details = orderDetailRepository.findByOrderId(orderId);
        for (OrderDetail detail : details) {
            bookRepository.findById(detail.getBookId()).ifPresent(book -> {
                if (book instanceof PhysicalBook physicalBook) {
                    physicalBook.setStockQuantity(physicalBook.getStockQuantity() + detail.getQuantity());
                    bookRepository.save(physicalBook);
                }
            });
        }

        order.setStatus("CANCELLED");
        return orderRepository.save(order);
    }
}