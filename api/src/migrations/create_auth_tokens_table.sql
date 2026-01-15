-- Create auth_tokens table for password reset and activation tokens
CREATE TABLE IF NOT EXISTS nsia_auth_tokens (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    token VARCHAR(255) NOT NULL UNIQUE,
    type ENUM('password_reset', 'activation') NOT NULL,
    expires_at DATETIME NOT NULL,
    used_at DATETIME NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_token (token),
    INDEX idx_user_type (user_id, type),
    INDEX idx_expires (expires_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Clean up expired tokens (can be run periodically)
-- DELETE FROM nsia_auth_tokens WHERE expires_at < NOW();
