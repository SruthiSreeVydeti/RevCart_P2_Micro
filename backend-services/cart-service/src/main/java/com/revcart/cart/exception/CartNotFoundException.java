package com.revcart.cart.exception;

public class CartNotFoundException extends RuntimeException {
    public CartNotFoundException(Long userId) {
        super("Cart not found for user ID: " + userId);
    }
}