package com.example.bookstore.controller;

import com.example.bookstore.dto.CheckoutRequest;
import com.example.bookstore.model.Book;
import com.example.bookstore.model.Order;
import com.example.bookstore.service.OrderService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/orders")
public class OrderController {

    private final OrderService orderService;

    public OrderController(OrderService orderService) {
        this.orderService = orderService;
    }

    @PostMapping("/place")
    public ResponseEntity<Order> placeOrder(@RequestParam("customerId") Long customerId,
                                            @RequestParam("bookId") String bookId,
                                            @RequestParam("quantity") int quantity,
                                            @RequestParam(value = "shippingAddress", required = false) String shippingAddress) {
        return ResponseEntity.ok(orderService.placeOrder(customerId, bookId, quantity, shippingAddress));
    }

    @PostMapping("/checkout")
    public ResponseEntity<?> checkout(@RequestBody CheckoutRequest request) {
        return ResponseEntity.ok(orderService.checkout(request));
    }

    @GetMapping
    public List<Order> getAllOrders() {
        return orderService.getAllOrders();
    }

    @GetMapping("/customer/{customerId}")
    public List<Order> getOrdersByCustomer(@PathVariable("customerId") Long customerId) {
        return orderService.getOrdersByCustomer(customerId);
    }

    @GetMapping("/{orderId}/details")
    public ResponseEntity<?> getOrderDetails(@PathVariable("orderId") String orderId) {
        return ResponseEntity.ok(orderService.getOrderDetails(orderId));
    }

    @GetMapping("/library/{customerId}")
    public List<Book> getCustomerEbooks(@PathVariable("customerId") Long customerId) {
        return orderService.getCustomerEbooks(customerId);
    }

    @GetMapping("/library/{customerId}/read/{bookId}")
    public ResponseEntity<?> readEbook(@PathVariable("customerId") Long customerId,
                                       @PathVariable("bookId") String bookId) {
        return ResponseEntity.ok(orderService.readEbook(customerId, bookId));
    }

    @PostMapping("/{orderId}/cancel")
    public ResponseEntity<Order> cancelOrder(@PathVariable("orderId") String orderId) {
        return ResponseEntity.ok(orderService.cancelOrder(orderId));
    }
}