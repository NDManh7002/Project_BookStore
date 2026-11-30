package com.example.bookstore.repository;

import com.example.bookstore.model.OrderDetail;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface OrderDetailRepository extends JpaRepository<OrderDetail, String>{
    List<OrderDetail> findByOrderId(String orderId);
    boolean existsByBookId(String bookId);
}
