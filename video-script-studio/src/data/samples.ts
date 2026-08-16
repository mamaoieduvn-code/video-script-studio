import { SampleIdea } from '../types';

export const SAMPLE_IDEAS: SampleIdea[] = [
  {
    title: "🎧 Review Tai nghe chống ồn",
    tag: "Sản phẩm",
    hasProduct: true,
    description: "Video review tai nghe không dây chống ồn chủ động trong tình huống văn phòng ồn ào và chuyến xe buýt giờ cao điểm.",
  },
  {
    title: "🍰 Tiệm bánh ngọt khởi nghiệp",
    tag: "Câu chuyện",
    hasProduct: true,
    description: "Câu chuyện truyền cảm hứng của cô gái trẻ vượt qua thử thách để tự tay làm ra những chiếc bánh ngọt thơm lừng tại tiệm bánh riêng.",
  },
  {
    title: "☕ Vlog Cà phê phong cách Địa Trung Hải",
    tag: "Vlog / LIFESTYLE",
    hasProduct: false,
    description: "Một ngày dạo quanh không gian quán cà phê phong cách Santorini ngập tràn ánh nắng, thưởng thức bánh pastry cùng bạn thân.",
  },
  {
    title: "🚀 Phim viễn tưởng Điệp viên thời gian",
    tag: "Phim ngắn AI",
    hasProduct: false,
    description: "Phim ngắn kịch tính về điệp viên du hành thời gian trở về quá khứ tìm lại chìa khóa bí mật giải cứu trái đất.",
  },
  {
    title: "🍳 Nồi chiên không dầu 15 phút",
    tag: "Gia dụng",
    hasProduct: true,
    description: "Trải nghiệm unbox và nấu bữa tối giòn rụm thơm ngon bằng nồi chiên không dầu thông minh cho gia đình trẻ bận rộn.",
  },
];

export const VISUAL_STYLES = [
  { 
    id: "Hiện thực", 
    name: "Hiện thực (Photorealistic)", 
    promptTag: "Photorealistic, highly detailed 8k, natural studio lighting, ultra-realistic texture",
    description: "Hình ảnh chân thực như ảnh chụp máy ảnh cơ độ phân giải cao"
  },
  { 
    id: "Điện ảnh 35mm", 
    name: "Điện ảnh (Cinematic 35mm)", 
    promptTag: "Cinematic film still, 35mm lens, moody lighting, shallow depth of field, blockbuster movie aesthetic",
    description: "Màu sắc phim điện ảnh với chiều sâu trường ảnh và ánh sáng kịch tính"
  },
  { 
    id: "Hoạt hình 3D", 
    name: "Hoạt hình 3D (Pixar/Disney)", 
    promptTag: "3D animation style, Pixar inspired, smooth textures, vibrant color palette, expressiveness",
    description: "Phong cách 3D hoạt hình vui nhộn, màu sắc tươi sáng"
  },
  { 
    id: "Anime Nhật Bản", 
    name: "Anime / Manga", 
    promptTag: "Makoto Shinkai style anime, detailed hand-drawn aesthetic, dramatic skies, expressive eyes",
    description: "Nét vẽ anime Nhật Bản tinh tế, bầu trời giàu cảm xúc"
  },
  { 
    id: "Cyberpunk", 
    name: "Cyberpunk Neon", 
    promptTag: "Cyberpunk aesthetic, glowing neon lights, futuristic city rain reflections, high tech dark visual",
    description: "Thành phố tương lai rực rỡ ánh đèn neon và phản chiếu mưa đêm"
  },
  { 
    id: "Chân dung Studio", 
    name: "Chân dung Studio", 
    promptTag: "Professional studio portrait, rembrandt lighting, sharp focus, clean backdrop",
    description: "Ánh sáng studio chuyên nghiệp, phông nền gọn gàng tôn vinh chủ thể"
  },
  { 
    id: "Vintage 90s", 
    name: "Vintage / Retro 90s", 
    promptTag: "90s nostalgic film photo, subtle film grain, warm muted tones, retro vibe",
    description: "Hạt film hoài niệm những năm 90s với tông màu ấm áp cổ điển"
  },
];

export const ASPECT_RATIOS: { value: '9:16' | '16:9' | '1:1' | '4:3'; label: string; desc: string }[] = [
  { value: "9:16", label: "9:16 (TikTok, Reels, Shorts)", desc: "Khung hình dọc tiêu chuẩn cho video ngắn" },
  { value: "16:9", label: "16:9 (YouTube, TV, PC)", desc: "Khung hình ngang truyền thống" },
  { value: "1:1", label: "1:1 (Instagram Square)", desc: "Khung hình vuông cân đối" },
  { value: "4:3", label: "4:3 (Màn ảnh cổ điển)", desc: "Khung hình vuông chuẩn điện ảnh xưa" },
];
