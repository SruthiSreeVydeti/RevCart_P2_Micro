http://YOUR_EC2_PUBLIC_IP:8080/actuator/health    # API Gateway
http://YOUR_EC2_PUBLIC_IP:8081/actuator/health    # User Service
http://YOUR_EC2_PUBLIC_IP:8082/actuator/health    # Product Service
http://YOUR_EC2_PUBLIC_IP:8083/actuator/health    # Cart Service
http://YOUR_EC2_PUBLIC_IP:8084/actuator/health    # Order Service
package com.revcart.analytics.repository;

import com.revcart.analytics.entity.OrderAnalytics;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;
import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface OrderAnalyticsRepository extends MongoRepository<OrderAnalytics, String> {
    List<OrderAnalytics> findByOrderDateBetween(LocalDateTime start, LocalDateTime end);
    List<OrderAnalytics> findByUserId(Long userId);
}
