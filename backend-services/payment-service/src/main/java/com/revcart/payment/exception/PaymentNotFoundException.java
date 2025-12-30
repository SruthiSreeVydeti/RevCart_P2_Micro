package com.revcart.payment.exception;

public class PaymentNotFoundException extends RuntimeException {
    public PaymentNotFoundException(Long id) {
        super("Payment not found with ID: " + id);
    }
    
    public PaymentNotFoundException(Long orderId, String type) {
        super("Payment not found for order ID: " + orderId);
    }
}