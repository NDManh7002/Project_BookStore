package com.example.bookstore.service;

import com.example.bookstore.model.User;
import com.example.bookstore.repository.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.Arrays;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

@Service 
public class AuthService {
    private final UserRepository userRepository;
    private final Map<String, Long> activeSessions = new ConcurrentHashMap<>();

    public AuthService(UserRepository userRepository){
        this.userRepository = userRepository;
    }

    public User register(String fullname, String email, String password){
        if(fullname == null || fullname.isBlank() || email == null || email.isBlank() || password == null || password.isBlank()){
            throw new RuntimeException("Vui lòng nhập họ tên, email, và mật khẩu!");
        }
        if(userRepository.existsByEmail(email.trim())){
            throw new RuntimeException("Email này đã được đăng kí!");
        }

        User user = new User();
        user.setFullname(fullname.trim());
        user.setEmail(email.trim());
        user.setPasswordHash(password);
        user.setRole("CUSTOMER");
        user.setCreateAt(LocalDateTime.now());
        return userRepository.save(user);
    }

    public Map<String, Object> login(String email, String password){
        User user = userRepository.findByEmail(email)
            .orElseThrow(()-> new ResponseStatusException(HttpStatus.UNAUTHORIZED,"Sai email hoặc mật khẩu!"));
        
        if(!user.getPasswordHash().equals(password)){
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED,"Sai email hoặc mật khẩu!");
        }

        String token = UUID.randomUUID().toString();
        activeSessions.put(token, user.getUserId());

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("token", token);
        response.put("userId", user.getUserId());
        response.put("fullname", user.getFullname());
        response.put("email", user.getEmail());
        response.put("role",user.getRole());
        return response;
    }

    public void logout(String authHeader){
        String token = extractToken(authHeader);
        if(token != null){
            activeSessions.remove(token);
        }
    }

    public User getCurrentUser(String authHeader){
        String token = extractToken(authHeader);
        if(token == null || !activeSessions.containsKey(token)){
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED,"Chưa đăng nhập hoặc phiên hết hạn!");
        }
        Long userId = activeSessions.get(token);
        return userRepository.findById(userId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED,"Tài khoản không tồn tại!"));
    }

    public User requireRole(String authHeader, String... allowedRoles){
        User user = getCurrentUser(authHeader);
        boolean permitted = Arrays.stream(allowedRoles)
            .anyMatch(role -> role.equalsIgnoreCase(user.getRole()));
        if(!permitted){
            throw new ResponseStatusException(
                HttpStatus.FORBIDDEN,
                "Tài khoản vai trò " + user.getRole() +" không có quyền thực hiện thao tác này!"
            );
        }
        return user;
    }

    private String extractToken(String authHeader){
        if(authHeader == null || authHeader.isBlank()) return null;
        if(authHeader.startsWith("Bearer ")){
            return authHeader.substring(7).trim();
        }
        return authHeader.trim();
    }
}
