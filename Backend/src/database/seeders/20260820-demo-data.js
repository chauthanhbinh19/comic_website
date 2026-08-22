'use strict';
const bcrypt = require('bcryptjs');
const crypto = require('crypto'); // Thư viện Node.js có sẵn để sinh UUID v4

module.exports = {
  async up(queryInterface, Sequelize) {
    const hashedPassword = await bcrypt.hash('123456', 10);

    // 1. Seed Users (50 users)
    const userData = [
      {
        id: crypto.randomUUID(),
        username: 'admin',
        email: 'admin@gmail.com',
        password: hashedPassword,
        role: 'ADMIN',
        coinBalance: 999999,
        isVip: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: crypto.randomUUID(),
        username: 'moderator',
        email: 'mod@gmail.com',
        password: hashedPassword,
        role: 'MODERATOR',
        coinBalance: 5000,
        isVip: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: crypto.randomUUID(),
        username: 'author_demo',
        email: 'author@gmail.com',
        password: hashedPassword,
        role: 'AUTHOR',
        coinBalance: 2000,
        isVip: false,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ];

    for (let i = 1; i <= 47; i++) {
      userData.push({
        id: crypto.randomUUID(),
        username: `user_${i}`,
        email: `user${i}@gmail.com`,
        password: hashedPassword,
        role: 'USER',
        coinBalance: Math.floor(Math.random() * 1000),
        isVip: i % 4 === 0,
        createdAt: new Date(),
        updatedAt: new Date(),
      });
    }

    await queryInterface.bulkInsert('users', userData);
    const adminId = userData[0].id;

    // 2. Seed Categories (10 thể loại)
    const categoryNames = [
      'Tiên Hiệp', 'Huyền Huyễn', 'Đô Thị', 'Khoa Huyễn', 'Võ Hiệp',
      'Lịch Sử', 'Kinh Dị', 'Game', 'Mạn Họa', 'Hệ Thống'
    ];
    const categorySlugs = [
      'tien-hiep', 'huyen-huyen', 'do-thi', 'khoa-huyen', 'vo-hiep',
      'lich-su', 'kinh-di', 'game', 'man-hoa', 'he-thong'
    ];

    const categoryData = categoryNames.map((name, index) => ({
      id: crypto.randomUUID(),
      name,
      slug: categorySlugs[index],
      description: `Mô tả thể loại ${name}`,
      createdAt: new Date(),
      updatedAt: new Date(),
    }));

    await queryInterface.bulkInsert('categories', categoryData);

    // 3. Seed Stories (50 truyện)
    const prefixes = ['Vô Địch', 'Thần Cấp', 'Toàn Trí', 'Trùng Sinh', 'Tuyệt Thế', 'Đại Phụng', 'Thần Thoại', 'Tối Cường'];
    const suffixes = ['Chi Chủ', 'Ma Tôn', 'Đan Đế', 'Đả Canh Nhân', 'Độc Giả', 'Đại Lục', 'Kỷ Nguyên', 'Vương Giả'];
    const authors = ['Cô Đơn Địa Cầu', 'sing N song', 'Đường Gia Tam Thiếu', 'Trạch Trư', 'Thần Đông', 'Ái Tiềm Thủy Đích Ô Tặc'];

    const storyData = [];
    for (let i = 1; i <= 50; i++) {
      const p = prefixes[i % prefixes.length];
      const s = suffixes[i % suffixes.length];
      const title = `${p} ${s} Vol.${i}`;
      const slug = `truyen-${i}-${p.toLowerCase().replace(/\s+/g, '-')}-${s.toLowerCase().replace(/\s+/g, '-')}`;

      storyData.push({
        id: crypto.randomUUID(),
        title,
        slug,
        authorName: authors[i % authors.length],
        description: `Mô tả chi tiết cho bộ truyện ${title}. Cuộc hành trình chinh phục đỉnh cao vô tận...`,
        coverImage: `https://picsum.photos/seed/story_${i}/300/400`,
        status: i % 5 === 0 ? 'COMPLETED' : 'ONGOING',
        viewCount: Math.floor(Math.random() * 100000) + 1000,
        ratingAvg: (Math.random() * 2 + 3).toFixed(1), // Đánh giá từ 3.0 đến 5.0
        ratingCount: Math.floor(Math.random() * 200) + 10,
        uploaderId: adminId,
        createdAt: new Date(),
        updatedAt: new Date(),
      });
    }

    await queryInterface.bulkInsert('stories', storyData);

    // 4. Seed story_categories (Bảng trung gian)
    const storyCategories = [];
    storyData.forEach((story, idx) => {
      const cat1 = categoryData[idx % categoryData.length].id;
      const cat2 = categoryData[(idx + 3) % categoryData.length].id;
      storyCategories.push(
        { id: crypto.randomUUID(), storyId: story.id, categoryId: cat1, createdAt: new Date(), updatedAt: new Date() },
        { id: crypto.randomUUID(), storyId: story.id, categoryId: cat2, createdAt: new Date(), updatedAt: new Date() }
      );
    });
    await queryInterface.bulkInsert('story_categories', storyCategories);

    // 5. Seed Chapters (50 Truyện x 15 Chương = 750 Chương)
    const chapterData = [];
    storyData.forEach((story) => {
      for (let c = 1; c <= 15; c++) {
        const isVip = c > 5;
        chapterData.push({
          id: crypto.randomUUID(),
          storyId: story.id,
          chapterNumber: c,
          title: `Chương ${c}: Diễn biến kịch tính phần ${c}`,
          slug: `chuong-${c}`,
          content: `Nội dung chi tiết chương ${c} của bộ truyện. Nhân vật chính thi triển tuyệt kỹ xé rách không gian...`,
          isVipOnly: isVip,
          priceCoin: isVip ? 10 : 0,
          viewCount: Math.floor(Math.random() * 2000) + 50,
          createdAt: new Date(),
          updatedAt: new Date(),
        });
      }
    });
    await queryInterface.bulkInsert('chapters', chapterData);

    // 6. Seed Comments
    const commentData = [];
    storyData.forEach((story) => {
      for (let k = 1; k <= 3; k++) {
        const randomUser = userData[Math.floor(Math.random() * userData.length)];
        commentData.push({
          id: crypto.randomUUID(),
          userId: randomUser.id,
          storyId: story.id,
          content: `Bộ truyện này cuốn quá! Hóng chương tiếp theo.`,
          createdAt: new Date(),
          updatedAt: new Date(),
        });
      }
    });
    await queryInterface.bulkInsert('comments', commentData);

    // 7. Seed Bookmarks (Tủ sách / Đánh dấu)
    const bookmarkData = [];
    for (let b = 0; b < 30; b++) {
      const randomUser = userData[b % userData.length];
      const randomStory = storyData[b % storyData.length];
      bookmarkData.push({
        id: crypto.randomUUID(),
        userId: randomUser.id,
        storyId: randomStory.id,
        createdAt: new Date(),
        updatedAt: new Date(),
      });
    }
    await queryInterface.bulkInsert('bookmarks', bookmarkData);

    // 8. Seed Ratings
    const ratingData = [];
    storyData.forEach((story) => {
      const randomUser = userData[Math.floor(Math.random() * userData.length)];
      ratingData.push({
        id: crypto.randomUUID(),
        userId: randomUser.id,
        storyId: story.id,
        star: Math.floor(Math.random() * 3) + 3, // 3 -> 5 sao
        comment: 'Truyện hay, tác giả viết chắc tay!',
        createdAt: new Date(),
        updatedAt: new Date(),
      });
    });
    await queryInterface.bulkInsert('ratings', ratingData);

    // 9. Seed vip_packages
    const vipPackages = [
      { id: crypto.randomUUID(), title: 'VIP 1 Tháng', price: 50000, durationDays: 30, isActive: true, createdAt: new Date(), updatedAt: new Date() },
      { id: crypto.randomUUID(), title: 'VIP 3 Tháng', price: 130000, durationDays: 90, isActive: true, createdAt: new Date(), updatedAt: new Date() },
      { id: crypto.randomUUID(), title: 'VIP 6 Tháng', price: 240000, durationDays: 180, isActive: true, createdAt: new Date(), updatedAt: new Date() },
      { id: crypto.randomUUID(), title: 'VIP 1 Năm', price: 450000, durationDays: 365, isActive: true, createdAt: new Date(), updatedAt: new Date() },
    ];
    await queryInterface.bulkInsert('vip_packages', vipPackages);

    // 10. Seed coin_packages
    const coinPackages = [
      { id: crypto.randomUUID(), title: 'Gói 100 Coin', price: 10000, coinAmount: 100, bonusCoin: 0, createdAt: new Date(), updatedAt: new Date() },
      { id: crypto.randomUUID(), title: 'Gói 200 Coin', price: 20000, coinAmount: 200, bonusCoin: 10, createdAt: new Date(), updatedAt: new Date() },
      { id: crypto.randomUUID(), title: 'Gói 500 Coin', price: 50000, coinAmount: 500, bonusCoin: 50, createdAt: new Date(), updatedAt: new Date() },
      { id: crypto.randomUUID(), title: 'Gói 1000 Coin', price: 100000, coinAmount: 1000, bonusCoin: 150, createdAt: new Date(), updatedAt: new Date() },
      { id: crypto.randomUUID(), title: 'Gói 5000 Coin', price: 500000, coinAmount: 5000, bonusCoin: 1000, createdAt: new Date(), updatedAt: new Date() },
    ];
    await queryInterface.bulkInsert('coin_packages', coinPackages);
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.bulkDelete('coin_packages', null, {});
    await queryInterface.bulkDelete('vip_packages', null, {});
    await queryInterface.bulkDelete('ratings', null, {});
    await queryInterface.bulkDelete('bookmarks', null, {});
    await queryInterface.bulkDelete('comments', null, {});
    await queryInterface.bulkDelete('chapters', null, {});
    await queryInterface.bulkDelete('story_categories', null, {});
    await queryInterface.bulkDelete('stories', null, {});
    await queryInterface.bulkDelete('categories', null, {});
    await queryInterface.bulkDelete('users', null, {});
  }
};