package com.example.bookstore.model;

import jakarta.persistence.*;

@Entity 
@Table (name = "shipments")
public class Shipment {
    @Id 
    @Column (name = "shipment_id")
    private String shipmentId;
    @Column (name = "order_id")
    private String orderId;
    @Column (name = "shipment_address")
    private String shipmentAddress;
    @Column (name = "tracking_code")
    private String trackingCode;
    @Column (name = "status")
    private String status;

    public Shipment(){}

    public String getShipmentId() {
        return shipmentId;
    }

    public void setShipmentId(String shipmentId) {
        this.shipmentId = shipmentId;
    }

    public String getOrderId() {
        return orderId;
    }

    public void setOrderId(String orderId) {
        this.orderId = orderId;
    }

    public String getShipmentAddress() {
        return shipmentAddress;
    }

    public void setShipmentAddress(String shipmentAddress) {
        this.shipmentAddress = shipmentAddress;
    }

    public String getTrackingCode() {
        return trackingCode;
    }

    public void setTrackingCode(String trackingCode) {
        this.trackingCode = trackingCode;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    
}
