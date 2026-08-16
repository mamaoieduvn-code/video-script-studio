import React, { useState } from 'react';
import { Sparkles, Upload, X, ArrowRight, Lightbulb, CheckCircle, Dices } from 'lucide-react';
import { SAMPLE_IDEAS } from '../data/samples';
import { ProductInfo, SampleIdea } from '../types';
import { generateRandomIdeaClient } from '../lib/clientGemini';

const GENRES = [
  "Lãng mạn, ngôn tình, ngọt ngào",
  "Khoa học viễn tưởng, tương lai, công nghệ",
  "Xuyên không, kỳ ảo, huyền huyễn",
  "Ý nghĩa, ấm áp, chữa lành, tình cảm gia đình",
  "Giật gân, bí ẩn, bất ngờ (Plot twist)",
  "Hài hước, vui nhộn, hottrend",
  "Đời sống sinh hoạt, thường ngày",
  "Chuyện công sở, đồng nghiệp, drama văn phòng"
];

interface Step0Props {
  onGenerateScript: (idea: string, hasProduct: boolean, productImage: ProductInfo | null) => Promise<void>;
  isLoading: boolean;
}

export const Step0InputIdea: React.FC<Step0Props> = ({ onGenerateScript, isLoading }) => {
  const [idea, setIdea] = useState('');
  const [hasProduct, setHasProduct] = useState(false);
  const [productImage, setProductImage] = useState<ProductInfo | null>(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [isSampleOpen, setIsSampleOpen] = useState(false);
  const [currentGenreIndex, setCurrentGenreIndex] = useState(0);
  const [isRandomizing, setIsRandomizing] = useState(false);

  const handleApplySample = (sample: SampleIdea) => {
    setIdea(sample.description);
    setHasProduct(sample.hasProduct);
    if (!sample.hasProduct) {
      setProductImage(null);
    }
    setErrorMsg('');
    setIsSampleOpen(false);
  };

  const handleRandomIdea = async () => {
    if (isRandomizing) return;
    setIsRandomizing(true);
    setErrorMsg('');
    try {
      const selectedGenre = GENRES[currentGenreIndex];
      const generatedIdea = await generateRandomIdeaClient(selectedGenre);
      if (generatedIdea && generatedIdea.trim()) {
        setIdea(generatedIdea.trim());
      } else {
        setErrorMsg('Không thể sinh ý tưởng ngẫu nhiên, vui lòng thử lại.');
      }
      // Tăng index theo vòng tròn (0 -> 7 -> 0)
      setCurrentGenreIndex((prev) => (prev + 1) % GENRES.length);
    } catch (err: any) {
      console.error('Lỗi khi sinh ý tưởng ngẫu nhiên:', err);
      setErrorMsg(err.message || 'Không thể kết nối đến AI. Vui lòng thử lại.');
    } finally {
      setIsRandomizing(false);
    }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setErrorMsg('Vui lòng chọn file hình ảnh hợp lệ (PNG, JPG, WEBP).');
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setErrorMsg('Kích thước ảnh tối đa 10MB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      setProductImage({
        dataUrl: reader.result as string,
        mimeType: file.type,
      });
      setErrorMsg('');
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!idea.trim()) {
      setErrorMsg('Vui lòng nhập mô tả ý tưởng video của bạn.');
      return;
    }

    if (hasProduct && !productImage) {
      setErrorMsg('Vì bạn chọn video có sản phẩm, vui lòng tải ảnh sản phẩm lên để AI phân tích chi tiết.');
      return;
    }

    setErrorMsg('');
    onGenerateScript(idea.trim(), hasProduct, productImage);
  };

  return (
    <div className="max-w-5xl mx-auto py-4 sm:py-6 px-3 sm:px-6">
      {/* Intro Hero Section */}
      <div className="text-center mb-6 sm:mb-8">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 text-xs font-semibold mb-3">
          <Sparkles className="w-3.5 h-3.5 text-amber-400" />
          <span>Biến Ý Tưởng Thành Bộ Prompt AI Tạo Ảnh & Video Chuẩn</span>
        </div>
        <h2 className="text-xl sm:text-3xl font-bold text-white tracking-tight mb-2">
          Nhập Ý Tưởng Video Của Bạn
        </h2>
        <p className="text-slate-400 text-xs sm:text-sm max-w-2xl mx-auto">
          AI Studio sẽ tự động biên tập kịch bản chi tiết, tạo prompt ảnh tham chiếu nhân vật & môi trường, và bộ prompt video cho từng cảnh dán sang Midjourney, Kling, Runway, Luma...
        </p>
      </div>

      {/* Main Form Card */}
      <form onSubmit={handleSubmit} className="bg-slate-800 border border-slate-700 rounded-2xl p-3.5 sm:p-7 shadow-lg space-y-5 sm:space-y-6">
        {/* 1. Textarea Idea Input */}
        <div>
          <div className="flex items-center justify-between gap-2 mb-2">
            <label htmlFor="video-idea-input" className="block text-xs sm:text-sm font-semibold text-slate-200">
              1. Mô tả ý tưởng video của bạn <span className="text-rose-400">*</span>
            </label>

            <button
              type="button"
              onClick={handleRandomIdea}
              disabled={isRandomizing}
              className="w-9 h-9 aspect-square shrink-0 rounded-xl bg-indigo-600/20 hover:bg-indigo-600/40 border border-indigo-500/30 flex items-center justify-center text-indigo-300 transition-all cursor-pointer active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
              title="Thử một ý tưởng ngẫu nhiên"
            >
              <Dices className={`w-4 h-4 text-indigo-300 ${isRandomizing ? 'animate-spin' : ''}`} />
            </button>
          </div>
          <textarea
            id="video-idea-input"
            rows={5}
            value={idea}
            onChange={(e) => setIdea(e.target.value)}
            placeholder="Ví dụ: Một video ngắn 30s mở đầu bằng cảnh một bạn trẻ mệt mỏi ở văn phòng giữa buổi chiều, mở tủ lạnh thấy chai nước ép trái cây tươi mát, sau khi uống cảm thấy tràn đầy năng lượng và bật nhảy khiêu vũ hào hứng cùng đồng nghiệp..."
            className="w-full p-3.5 bg-slate-900/50 border border-slate-700 rounded-xl text-slate-100 text-sm placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all"
          />
        </div>

        {/* 2. Product Toggle & Upload */}
        <div className="p-4 bg-slate-900/50 rounded-xl border border-slate-700 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <span className="text-sm font-semibold text-slate-200 block">
                2. Video có sản phẩm cụ thể cần xuất hiện không?
              </span>
              <span className="text-xs text-slate-400">
                Nếu chọn Có, bạn tải ảnh sản phẩm lên để AI phân tích kiểu dáng, màu sắc và đưa vào prompt liên quan.
              </span>
            </div>

            <div className="flex items-center gap-2 bg-slate-900 p-1 rounded-lg border border-slate-800 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setHasProduct(false);
                  setProductImage(null);
                }}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-all cursor-pointer ${
                  !hasProduct
                    ? 'bg-slate-800 text-white shadow'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Không
              </button>
              <button
                type="button"
                onClick={() => setHasProduct(true)}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-all cursor-pointer ${
                  hasProduct
                    ? 'bg-indigo-600 text-white shadow shadow-indigo-600/30'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Có sản phẩm
              </button>
            </div>
          </div>

          {/* Image Upload Area if hasProduct is true */}
          {hasProduct && (
            <div className="pt-2 border-t border-slate-800">
              <span className="block text-xs font-semibold text-slate-300 mb-2">
                Tải ảnh sản phẩm thực tế <span className="text-rose-400">(Bắt buộc)</span>
              </span>

              {productImage ? (
                <div className="flex items-center gap-4 p-3 bg-slate-900 rounded-xl border border-indigo-500/30">
                  <img
                    src={productImage.dataUrl}
                    alt="Sản phẩm"
                    className="w-20 h-20 object-cover rounded-lg border border-slate-700 bg-slate-950"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-400 mb-1">
                      <CheckCircle className="w-4 h-4" />
                      <span>Đã tải ảnh sản phẩm thành công</span>
                    </div>
                    <p className="text-[11px] text-slate-400">
                      Ảnh này sẽ được Gemini phân tích đặc điểm và đưa vào prompt mô tả sản phẩm ở Bước 3.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setProductImage(null)}
                    className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors cursor-pointer"
                    title="Xóa ảnh này"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <label className="flex flex-col items-center justify-center p-6 bg-slate-900 border-2 border-dashed border-slate-700 hover:border-indigo-500 rounded-xl cursor-pointer transition-all group">
                  <Upload className="w-8 h-8 text-indigo-400 group-hover:scale-110 transition-transform mb-2" />
                  <span className="text-xs font-semibold text-slate-200 mb-1">
                    Bấm để tải ảnh sản phẩm thực tế
                  </span>
                  <span className="text-[11px] text-slate-400">
                    Chấp nhận PNG, JPG, WEBP (Tối đa 10MB)
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageUpload}
                    className="hidden"
                  />
                </label>
              )}
            </div>
          )}
        </div>

        {/* 3. Sample Ideas Quick Select (Collapsible Accordion on Mobile, Always Visible on Desktop) */}
        <div>
          {/* Mobile Accordion Toggle Header */}
          <button
            type="button"
            onClick={() => setIsSampleOpen(!isSampleOpen)}
            className="md:hidden w-full flex items-center justify-between p-3 rounded-xl bg-slate-900/80 border border-slate-700 text-xs font-semibold text-slate-300 hover:text-white transition-all cursor-pointer mb-2.5"
          >
            <div className="flex items-center gap-2">
              <Lightbulb className="w-4 h-4 text-amber-400" />
              <span>💡 Xem gợi ý mẫu</span>
            </div>
            <span className="text-indigo-400 text-[11px] font-semibold flex items-center gap-1">
              {isSampleOpen ? 'Thu gọn ▴' : 'Bấm để chọn mẫu ▾'}
            </span>
          </button>

          {/* Desktop Header */}
          <div className="hidden md:flex items-center gap-2 mb-2.5 text-xs font-semibold text-slate-300">
            <Lightbulb className="w-4 h-4 text-amber-400" />
            <span>Gợi ý mẫu bấm chọn nhanh:</span>
          </div>

          {/* Sample Cards Container */}
          <div className={`grid grid-cols-1 md:grid-cols-3 gap-3 ${isSampleOpen ? 'grid' : 'hidden md:grid'}`}>
            {/* Help & Templates Card (Position 1) */}
            <button
              type="button"
              onClick={handleRandomIdea}
              className="text-left p-3.5 rounded-xl bg-slate-900/50 border border-slate-700 hover:border-indigo-500/50 hover:bg-slate-900 transition-all text-xs group cursor-pointer flex flex-col justify-between h-full w-full"
            >
              <div className="font-semibold text-slate-200 group-hover:text-indigo-400 mb-1.5 flex flex-col items-start gap-1 sm:flex-row sm:items-center sm:justify-between w-full">
                <span className="font-bold text-slate-100 text-xs sm:text-sm leading-snug break-words">💡 Hướng dẫn & Chọn mẫu</span>
                <span className="text-[10px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 shrink-0">TRỢ GIÚP</span>
              </div>
              <p className="text-slate-400 text-[11px] line-clamp-3 leading-relaxed">
                Bấm vào một mẫu bất kỳ bên cạnh để tải gợi ý kịch bản có sẵn, hoặc nhấn nút{' '}
                <span className="inline-flex items-center align-middle mx-1">
                  <Dices className={`w-4 h-4 text-indigo-300 ${isRandomizing ? 'animate-spin' : ''}`} />
                </span>{' '}
                Tạo ý tưởng ngẫu nhiên để AI tự đề xuất...
              </p>
            </button>

            {SAMPLE_IDEAS.map((sample, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => handleApplySample(sample)}
                className="text-left p-3.5 rounded-xl bg-slate-900/50 border border-slate-700 hover:border-indigo-500/50 hover:bg-slate-900 transition-all text-xs group cursor-pointer flex flex-col justify-between h-full w-full"
              >
                <div className="font-semibold text-slate-200 group-hover:text-indigo-400 mb-1.5 flex flex-col items-start gap-1 sm:flex-row sm:items-center sm:justify-between w-full">
                  <span className="font-bold text-slate-100 text-xs sm:text-sm leading-snug break-words">{sample.title}</span>
                  <span className="text-[10px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded bg-slate-800 text-slate-400 border border-slate-700 shrink-0">
                    {sample.tag || sample.category || 'Ý TƯỞNG'}
                  </span>
                </div>
                <p className="text-slate-400 text-[11px] line-clamp-2 leading-relaxed">{sample.description}</p>
              </button>
            ))}
          </div>
        </div>

        {/* Error message */}
        {errorMsg && (
          <div className="p-3 bg-rose-500/10 border border-rose-500/20 rounded-xl text-xs text-rose-300 font-medium">
            {errorMsg}
          </div>
        )}

        {/* Submit Button */}
        <div className="pt-2">
          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-4 px-6 rounded-xl bg-gradient-to-r from-indigo-600 via-indigo-500 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white font-bold text-sm tracking-wide shadow-lg shadow-indigo-600/30 flex items-center justify-center gap-2 transition-all transform hover:-translate-y-0.5 disabled:opacity-50 disabled:transform-none cursor-pointer"
          >
            {isLoading ? (
              <>
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                <span>Đang phân tích ý tưởng & biên tập kịch bản...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-5 h-5 text-amber-300" />
                <span>Tạo kịch bản (Sang bước 1)</span>
                <ArrowRight className="w-5 h-5 ml-1" />
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
};
