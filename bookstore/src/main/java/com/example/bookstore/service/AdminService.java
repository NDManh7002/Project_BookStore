package com.example.bookstore.service;

import com.example.bookstore.model.*;
import com.example.bookstore.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class AdminService {

    private final BookRepository bookRepository;
    private final CategoryRepository categoryRepository;
    private final OrderRepository orderRepository;
    private final OrderDetailRepository orderDetailRepository;
    private final ShipmentRepository shipmentRepository;
    private final UserRepository userRepository;

    public AdminService(BookRepository bookRepository,
                        CategoryRepository categoryRepository,
                        OrderRepository orderRepository,
                        OrderDetailRepository orderDetailRepository,
                        ShipmentRepository shipmentRepository,
                        UserRepository userRepository) {
        this.bookRepository = bookRepository;
        this.categoryRepository = categoryRepository;
        this.orderRepository = orderRepository;
        this.orderDetailRepository = orderDetailRepository;
        this.shipmentRepository = shipmentRepository;
        this.userRepository = userRepository;
    }

    // --- QUẢN LÝ THỂ LOẠI (ADMIN) ---

    public Category createCategory(String name) {
        if (name == null || name.isBlank()) {
            throw new RuntimeException("Tên thể loại không được để trống!");
        }
        if (categoryRepository.existsByNameIgnoreCase(name.trim())) {
            throw new RuntimeException("Thể loại '" + name.trim() + "' đã tồn tại!");
        }
        Category category = new Category();
        category.setName(name.trim());
        return categoryRepository.save(category);
    }

    // --- QUẢN LÝ SÁCH (ADMIN) ---

    public PhysicalBook createPhysicalBook(PhysicalBook book) {
        validateNewBook(book);
        if (book.getStockQuantity() < 0) {
            throw new RuntimeException("Số lượng tồn kho không được âm!");
        }
        return bookRepository.save(book);
    }

    public EBook createEBook(EBook book) {
        validateNewBook(book);
        return bookRepository.save(book);
    }

    public PhysicalBook updatePhysicalBook(String bookId, PhysicalBook updated) {
        Book existing = bookRepository.findById(bookId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy sách: " + bookId));
        if (!(existing instanceof PhysicalBook)) {
            throw new RuntimeException("Mã " + bookId + " không phải là sách giấy!");
        }
        updated.setBookId(bookId);
        return bookRepository.save(updated);
    }

    public EBook updateEBook(String bookId, EBook updated) {
        Book existing = bookRepository.findById(bookId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy sách: " + bookId));
        if (!(existing instanceof EBook)) {
            throw new RuntimeException("Mã " + bookId + " không phải là E-book!");
        }
        updated.setBookId(bookId);
        return bookRepository.save(updated);
    }

    public PhysicalBook updateStock(String bookId, int stockQuantity) {
        if (stockQuantity < 0) {
            throw new RuntimeException("Số lượng tồn kho không được âm!");
        }
        Book existing = bookRepository.findById(bookId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy sách: " + bookId));
        if (!(existing instanceof PhysicalBook physicalBook)) {
            throw new RuntimeException("Chỉ sách giấy mới quản lý tồn kho!");
        }
        physicalBook.setStockQuantity(stockQuantity);
        return bookRepository.save(physicalBook);
    }

    public void deleteBook(String bookId) {
        if (!bookRepository.existsById(bookId)) {
            throw new RuntimeException("Không tìm thấy sách: " + bookId);
        }
        if (orderDetailRepository.existsByBookId(bookId)) {
            throw new RuntimeException("Không thể xóa sách '" + bookId + "' vì đã phát sinh đơn hàng!");
        }
        bookRepository.deleteById(bookId);
    }

    private void validateNewBook(Book book) {
        if (book.getBookId() == null || book.getBookId().isBlank()) {
            throw new RuntimeException("Mã sách (bookId) không được để trống!");
        }
        if (bookRepository.existsById(book.getBookId())) {
            throw new RuntimeException("Mã sách '" + book.getBookId() + "' đã tồn tại!");
        }
        if (book.getPrice() == null || book.getPrice().compareTo(BigDecimal.ZERO) < 0) {
            throw new RuntimeException("Giá sách không hợp lệ!");
        }
    }

    // --- QUẢN LÝ ĐƠN & GIAO HÀNG (STAFF / ADMIN) ---

    public List<Order> getAllOrders() {
        return orderRepository.findAll();
    }

    public List<Shipment> getShipments(String status) {
        if (status != null && !status.isBlank()) {
            return shipmentRepository.findByStatus(status.toUpperCase());
        }
        return shipmentRepository.findAll();
    }

    @Transactional
    public Shipment updateShipmentStatus(String shipmentId, String newStatus) {
        Shipment shipment = shipmentRepository.findById(shipmentId)
                .orElseThrow(() -> new RuntimeException("Không tìm thấy phiếu giao hàng: " + shipmentId));

        String current = shipment.getStatus();
        String target = newStatus.toUpperCase();

        boolean validTransition =
                ("WAITING_CONFIRM".equals(current) && "SHIPPING".equals(target)) ||
                ("SHIPPING".equals(current) && "DELIVERED".equals(target));

        if (!validTransition) {
            throw new RuntimeException("Không thể chuyển trạng thái từ " + current + " sang " + target
                    + " (chỉ hỗ trợ WAITING_CONFIRM -> SHIPPING -> DELIVERED)!");
        }

        shipment.setStatus(target);
        Shipment saved = shipmentRepository.save(shipment);

        if ("DELIVERED".equals(target)) {
            orderRepository.findById(shipment.getOrderId()).ifPresent(order -> {
                order.setStatus("COMPLETED");
                orderRepository.save(order);
            });
        }

        return saved;
    }

    // --- THỐNG KÊ DASHBOARD (STAFF / ADMIN) ---

    public Map<String, Object> getDashboardStats() {
        Map<String, Long> ordersByStatus = new LinkedHashMap<>();
        ordersByStatus.put("PAID_PROCESSING", orderRepository.countByStatus("PAID_PROCESSING"));
        ordersByStatus.put("COMPLETED", orderRepository.countByStatus("COMPLETED"));
        ordersByStatus.put("CANCELLED", orderRepository.countByStatus("CANCELLED"));

        List<PhysicalBook> lowStockBooks = bookRepository.findAll().stream()
                .filter(b -> b instanceof PhysicalBook pb && pb.getStockQuantity() < 5)
                .map(b -> (PhysicalBook) b)
                .toList();

        Map<String, Object> stats = new LinkedHashMap<>();
        stats.put("totalRevenue", orderRepository.calculateTotalRevenue());
        stats.put("totalOrders", orderRepository.count());
        stats.put("ordersByStatus", ordersByStatus);
        stats.put("totalBooks", bookRepository.count());
        stats.put("totalUsers", userRepository.count());
        stats.put("lowStockBooks", lowStockBooks);
        return stats;
    }
}