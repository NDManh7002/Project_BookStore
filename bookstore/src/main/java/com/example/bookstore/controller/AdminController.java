package com.example.bookstore.controller;

import com.example.bookstore.model.*;
import com.example.bookstore.service.AdminService;
import com.example.bookstore.service.AuthService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/admin")
public class AdminController {

    private final AdminService adminService;
    private final AuthService authService;

    public AdminController(AdminService adminService, AuthService authService) {
        this.adminService = adminService;
        this.authService = authService;
    }

    // --- THỂ LOẠI & SÁCH: CHỈ ADMIN ---

    @PostMapping("/categories")
    public ResponseEntity<Category> createCategory(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @RequestBody Map<String, String> body) {
        authService.requireRole(authHeader, "ADMIN");
        return ResponseEntity.ok(adminService.createCategory(body.get("name")));
    }

    @PostMapping("/books/physical")
    public ResponseEntity<PhysicalBook> createPhysicalBook(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @RequestBody PhysicalBook book) {
        authService.requireRole(authHeader, "ADMIN");
        return ResponseEntity.ok(adminService.createPhysicalBook(book));
    }

    @PostMapping("/books/ebook")
    public ResponseEntity<EBook> createEBook(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @RequestBody EBook book) {
        authService.requireRole(authHeader, "ADMIN");
        return ResponseEntity.ok(adminService.createEBook(book));
    }

    @PutMapping("/books/physical/{bookId}")
    public ResponseEntity<PhysicalBook> updatePhysicalBook(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @PathVariable("bookId") String bookId,
            @RequestBody PhysicalBook book) {
        authService.requireRole(authHeader, "ADMIN");
        return ResponseEntity.ok(adminService.updatePhysicalBook(bookId, book));
    }

    @PutMapping("/books/ebook/{bookId}")
    public ResponseEntity<EBook> updateEBook(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @PathVariable("bookId") String bookId,
            @RequestBody EBook book) {
        authService.requireRole(authHeader, "ADMIN");
        return ResponseEntity.ok(adminService.updateEBook(bookId, book));
    }

    @DeleteMapping("/books/{bookId}")
    public ResponseEntity<?> deleteBook(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @PathVariable("bookId") String bookId) {
        authService.requireRole(authHeader, "ADMIN");
        adminService.deleteBook(bookId);
        return ResponseEntity.ok(Map.of("message", "Đã xóa sách " + bookId));
    }

    // --- KHO, GIAO HÀNG & THỐNG KÊ: CẢ STAFF VÀ ADMIN ---

    @PatchMapping("/books/{bookId}/stock")
    public ResponseEntity<PhysicalBook> updateStock(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @PathVariable("bookId") String bookId,
            @RequestParam("stockQuantity") int stockQuantity) {
        authService.requireRole(authHeader, "ADMIN", "STAFF");
        return ResponseEntity.ok(adminService.updateStock(bookId, stockQuantity));
    }

    @GetMapping("/orders")
    public ResponseEntity<?> getAllOrders(
            @RequestHeader(value = "Authorization", required = false) String authHeader) {
        authService.requireRole(authHeader, "ADMIN", "STAFF");
        return ResponseEntity.ok(adminService.getAllOrders());
    }

    @GetMapping("/shipments")
    public ResponseEntity<?> getShipments(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @RequestParam(value = "status", required = false) String status) {
        authService.requireRole(authHeader, "ADMIN", "STAFF");
        return ResponseEntity.ok(adminService.getShipments(status));
    }

    @PutMapping("/shipments/{shipmentId}/status")
    public ResponseEntity<Shipment> updateShipmentStatus(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @PathVariable("shipmentId") String shipmentId,
            @RequestParam("status") String status) {
        authService.requireRole(authHeader, "ADMIN", "STAFF");
        return ResponseEntity.ok(adminService.updateShipmentStatus(shipmentId, status));
    }

    @GetMapping("/stats")
    public ResponseEntity<?> getDashboardStats(
            @RequestHeader(value = "Authorization", required = false) String authHeader) {
        authService.requireRole(authHeader, "ADMIN", "STAFF");
        return ResponseEntity.ok(adminService.getDashboardStats());
    }
}