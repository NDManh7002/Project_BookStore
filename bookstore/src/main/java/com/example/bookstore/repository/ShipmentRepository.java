package com.example.bookstore.repository;

import com.example.bookstore.model.Shipment;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ShipmentRepository extends JpaRepository<Shipment, String> {
    Optional<Shipment> findByOrderId(String orderId);
    java.util.List<Shipment> findByStatus(String status);
}
