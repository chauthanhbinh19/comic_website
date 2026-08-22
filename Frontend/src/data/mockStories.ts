import type { Story } from '../types'

const covers = [
  'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=600&q=80',
  'https://images.unsplash.com/photo-1578632767115-351597cf2477?auto=format&fit=crop&w=600&q=80',
  'https://images.unsplash.com/photo-1534447677768-be436bb09401?auto=format&fit=crop&w=600&q=80',
  'https://images.unsplash.com/photo-1516589178581-6cd7833ae3b2?auto=format&fit=crop&w=600&q=80',
  'https://images.unsplash.com/photo-1531058020387-3be344556be6?auto=format&fit=crop&w=600&q=80',
  'https://images.unsplash.com/photo-1500534623283-312aade485b7?auto=format&fit=crop&w=600&q=80',
]

export const stories: Story[] = [
  { id: '1', title: 'Thanh Sơn', slug: 'thanh-son', author: 'Hội Thuyết Thoại Đích Trửu Tử', genre: 'Tiên Hiệp', description: 'Thiên tài Trần Tích tự đưa mình vào bệnh viện tâm thần. Khi kế hoạch kết thúc, hắn xuyên không đến một thế giới cổ đại đầy âm mưu.', cover: covers[0], chapters: 120, views: '681k', rating: 4.9, status: 'Đang ra', updated: 'Vừa xong', tags: ['Tiên Hiệp', 'Trí Đấu'] },
  { id: '2', title: 'Từ Môn Phái Võ Lâm Đến Trường Sinh Tiên Môn', slug: 'tu-mon-phai-vo-lam-den-truong-sinh-tien-mon', author: 'Tử Mặc', genre: 'Tiên Hiệp', description: 'Một con đường tu hành bắt đầu từ võ lâm, từng bước mở ra cánh cửa trường sinh.', cover: covers[1], chapters: 151, views: '151k', rating: 4.7, status: 'Đang ra', updated: '5 phút trước', tags: ['Tiên Hiệp', 'Tu Luyện'] },
  { id: '3', title: 'Không Có Tiền Tu Cái Gì Tiên?', slug: 'khong-co-tien-tu-cai-gi-tien', author: 'Mộc Bạch', genre: 'Khoa Huyễn', description: 'Không có tài nguyên thì tu tiên thế nào? Một hành trình kỳ lạ giữa tiền bạc và đại đạo.', cover: covers[2], chapters: 251, views: '251k', rating: 4.6, status: 'Hoàn thành', updated: '12 phút trước', tags: ['Khoa Huyễn', 'Hài Hước'] },
  { id: '4', title: 'Vớt Thi Nhân', slug: 'vot-thi-nhan', author: 'Dạ Hành', genre: 'Linh Dị', description: 'Dòng sông đêm nay lại nổi lên một cái xác. Người vớt xác không biết mình đã bước vào câu chuyện nào.', cover: covers[3], chapters: 453, views: '453k', rating: 4.8, status: 'Đang ra', updated: '20 phút trước', tags: ['Linh Dị', 'Trinh Thám'] },
  { id: '5', title: 'Trận Vấn Trường Sinh', slug: 'tran-van-truong-sinh', author: 'Hà Bất Ngữ', genre: 'Tiên Hiệp', description: 'Hỏi trời một trận, hỏi người một đời. Con đường trường sinh chưa bao giờ dễ đi.', cover: covers[4], chapters: 195, views: '195k', rating: 4.8, status: 'Đang ra', updated: '32 phút trước', tags: ['Tiên Hiệp', 'Cổ Phong'] },
  { id: '6', title: 'Xích Tâm Tuần Thiên', slug: 'xich-tam-tuan-thien', author: 'Tình Hà Dĩ Thậm', genre: 'Huyền Huyễn', description: 'Mang một trái tim son, đi qua núi sông vạn dặm để tìm câu trả lời cho vận mệnh.', cover: covers[5], chapters: 284, views: '284k', rating: 4.9, status: 'Đang ra', updated: '45 phút trước', tags: ['Huyền Huyễn', 'Cổ Đại'] },
]

export const categories = ['Đô Thị', 'Tiên Hiệp', 'Võ Hiệp', 'Khoa Huyễn', 'Sinh Tồn', 'Phiêu Lưu', 'Hành Động', 'Xây Dựng', 'Trinh Thám', 'Tình Cảm']
