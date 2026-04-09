-- Create payment_tbl table for subscription management
CREATE TABLE IF NOT EXISTS payment_tbl (
    payment_id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    subscription ENUM('free', 'monthly', 'yearly') NOT NULL,
    amount INT NOT NULL,
    payment_day DATE NOT NULL,
    expires_at DATE NOT NULL,
    status ENUM('active', 'expired', 'cancelled') DEFAULT 'active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Create index for faster user subscription lookups
CREATE INDEX idx_user_subscription ON payment_tbl(user_id, status, expires_at);
