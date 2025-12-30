package com.revcart.order.exception;

public class OrderNotFoundException extends RuntimeException {
    public OrderNotFoundException(Long id) {
        super("Order not found with ID: " + id);
    }
    
    public OrderNotFoundException(String orderNumber) {
        super("Order not found with number: " + orderNumber);
    }
}