package com.example.bookstore.model;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity 
@Table (name = "orders")
public class Order {
    @Id 
    @Column (name = "order_id")
    private String orderId;
    @Column (name = "customer_id", nullable = false)
    private Long customerId;
    @Column (name = "total_amount", nullable = false)
    private BigDecimal totalAmount;
    @Column (name = "status",nullable = false)
    private String status;
    @Column (name = "created_at")
    private LocalDateTime createdAt;
    @Column (name = "shipping_fee")
    private BigDecimal shippingFee;
    @Column (name = "shipping_address")
    private String shippingAddress;

    public Order(){}

    public String getOrderId() {
        return orderId;
    }

    public void setOrderId(String orderId) {
        this.orderId = orderId;
    }

    public Long getCustomerId() {
        return customerId;
    }

    public void setCustomerId(Long customerId) {
        this.customerId = customerId;
    }

    public BigDecimal getTotalAmount() {
        return totalAmount;
    }

    public void setTotalAmount(BigDecimal totalAmount) {
        this.totalAmount = totalAmount;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }

    public BigDecimal getShippingFee() {
        return shippingFee;
    }

    public void setShippingFee(BigDecimal shippingFee) {
        this.shippingFee = shippingFee;
    }

    public String getShippingAddress() {
        return shippingAddress;
    }

    public void setShippingAddress(String shippingAddress) {
        this.shippingAddress = shippingAddress;
    }
}
