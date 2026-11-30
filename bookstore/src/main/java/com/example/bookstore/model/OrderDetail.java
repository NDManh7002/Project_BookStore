package com.example.bookstore.model;

import jakarta.persistence.*;
import java.math.BigDecimal;

@Entity 
@Table (name = "order_details")
public class OrderDetail {
    @Id 
    @Column (name = "detail_id")
    private String detailId;
    @Column (name = "order_id")
    private String orderId;
    @Column (name = "book_id")
    private String bookId;
    @Column (name = "quantity")
    private int quantity;
    @Column (name = "unit_price")
    private BigDecimal unitPrice;

    public OrderDetail(){}

    public String getDetailId() {
        return detailId;
    }

    public void setDetailId(String detailId) {
        this.detailId = detailId;
    }

    public String getOrderId() {
        return orderId;
    }

    public void setOrderId(String orderId) {
        this.orderId = orderId;
    }

    public String getBookId() {
        return bookId;
    }

    public void setBookId(String bookId) {
        this.bookId = bookId;
    }

    public int getQuantity() {
        return quantity;
    }

    public void setQuantity(int quantity) {
        this.quantity = quantity;
    }

    public BigDecimal getUnitPrice() {
        return unitPrice;
    }

    public void setUnitPrice(BigDecimal unitPrice) {
        this.unitPrice = unitPrice;
    }

    
}
