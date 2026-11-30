package com.example.bookstore.model;

import java.time.LocalDateTime;

import jakarta.persistence.*;

@Entity
@Table(name = "digital_library")
@IdClass(DigitalLibraryId.class)
public class DigitalLibrary {
    @Id
    @Column(name = "customer_id")
    private Long customerId;
    @Id
    @Column(name = "ebook_id")
    private String ebookId;
    @Column(name = "unlocked_at")
    private LocalDateTime unlockedAt;

    public Long getCustomerId() {
        return customerId;
    }

    public void setCustomerId(Long customerId) {
        this.customerId = customerId;
    }

    public String getEbookId() {
        return ebookId;
    }

    public void setEbookId(String ebookId) {
        this.ebookId = ebookId;
    }

    public LocalDateTime getUnlockedAt() {
        return unlockedAt;
    }

    public void setUnlockedAt(LocalDateTime unlockedAt) {
        this.unlockedAt = unlockedAt;
    }

}
