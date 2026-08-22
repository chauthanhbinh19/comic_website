const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { userRepository } = require('../repositories');

class AuthService {
  async register({ username, email, password }) {
    const existingEmail = await userRepository.findByEmail(email);
    if (existingEmail) throw new Error('Email đã được sử dụng!');

    const existingUsername = await userRepository.findByUsername(username);
    if (existingUsername) throw new Error('Tên người dùng đã tồn tại!');

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await userRepository.create({
      username,
      email,
      password: hashedPassword,
    });

    return { id: user.id, username: user.username, email: user.email };
  }

  async login({ email, password }) {
    const user = await userRepository.findByEmail(email);
    if (!user) throw new Error('Email hoặc mật khẩu không đúng!');

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) throw new Error('Email hoặc mật khẩu không đúng!');

    const token = jwt.sign(
      { id: user.id, role: user.role },
      process.env.JWT_SECRET || 'secret_key',
      { expiresIn: '7d' }
    );

    return {
      token,
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        role: user.role,
        avatar: user.avatar,
        coinBalance: user.coinBalance,
        isVip: user.isVip,
      },
    };
  }
}

module.exports = new AuthService();