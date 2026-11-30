package com.example.bookstore.repository;

import com.example.bookstore.model.DigitalLibrary;
import com.example.bookstore.model.DigitalLibraryId;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

public interface DigitalLibraryRepository extends JpaRepository<DigitalLibrary, DigitalLibraryId> {
    boolean existsByCustomerIdAndEbookId(Long customerId, String ebookId);
    List<DigitalLibrary> findByCustomerId(Long customerId);
}
