import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json({ limit: "25mb" }));

// Lazy Google GenAI Client getter
function getGeminiClient(customApiKey?: string): GoogleGenAI {
  const apiKey = customApiKey?.trim() || process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("Chưa có Gemini API Key. Vui lòng bấm vào biểu tượng 🔑 ở góc trên bên phải để nhập API Key.");
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

// Helper for calling Gemini with JSON schema output
async function generateJson<T>(promptParts: any[], schema: any, systemInstruction?: string, customApiKey?: string): Promise<T> {
  const apiKey = customApiKey?.trim() || process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("Chưa có Gemini API Key. Vui lòng bấm vào biểu tượng 🔑 ở góc trên bên phải để nhập API Key.");
  }

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });

  const modelsToTry = ["gemini-3.6-flash", "gemini-3.1-flash-lite", "gemini-flash-latest"];
  let lastError: any = null;

  for (const model of modelsToTry) {
    try {
      const response = await ai.models.generateContent({
        model,
        contents: promptParts,
        config: {
          systemInstruction: systemInstruction || "Bạn là một đạo diễn kịch bản và chuyên gia AI prompt hàng đầu cho video ngắn (TikTok, Reels, Shorts). Hãy trả về JSON đúng cấu trúc yêu cầu.",
          responseMimeType: "application/json",
          responseSchema: schema,
          temperature: 0.7,
        },
      });

      const text = response.text || "{}";
      return JSON.parse(text) as T;
    } catch (err: any) {
      lastError = err;
      const errString = String(err?.message || err);
      if (
        errString.includes("429") ||
        errString.includes("RESOURCE_EXHAUSTED") ||
        errString.includes("Quota exceeded") ||
        errString.includes("limit: 20")
      ) {
        console.warn(`[Gemini Server API] Model ${model} hit rate/quota limit (429), attempting fallback...`);
        await new Promise((resolve) => setTimeout(resolve, 1000));
        continue;
      }
      throw err;
    }
  }

  if (lastError) {
    const errString = String(lastError?.message || lastError);
    if (
      errString.includes("429") ||
      errString.includes("RESOURCE_EXHAUSTED") ||
      errString.includes("Quota exceeded") ||
      errString.includes("limit: 20")
    ) {
      throw new Error(
        "Lượt gọi AI miễn phí tạm thời quá tải (Quota limit 429). Vui lòng thử lại sau 30-60 giây hoặc nhấn biểu tượng 🔑 ở góc trên bên phải để nhập Gemini API Key cá nhân của bạn để tiếp tục ngay."
      );
    }
    throw lastError;
  }

  throw new Error("Không thể kết nối tới AI. Vui lòng thử lại.");
}

// API Route 1: Generate Script & Structure from Idea
app.post("/api/generate-script", async (req, res) => {
  try {
    const { idea, hasProduct, productImage, isRegenerate, customApiKey } = req.body;

    if (!idea || typeof idea !== "string") {
      return res.status(400).json({ error: "Vui lòng nhập ý tưởng kịch bản." });
    }

    const contents: any[] = [];

    // If product image provided, include base64 part
    let productInstruction = "";
    if (hasProduct && productImage?.dataUrl) {
      const base64Data = productImage.dataUrl.replace(/^data:image\/[^;]+;base64,/, "");
      contents.push({
        inlineData: {
          mimeType: productImage.mimeType || "image/jpeg",
          data: base64Data,
        },
      });
      productInstruction = "Trong hình ảnh đính kèm là sản phẩm thật. Hãy phân tích đặc điểm nổi bật của sản phẩm này (màu sắc, kiểu dáng, nhãn hiệu/logo, công dụng) và đưa mô tả sản phẩm vào kịch bản kịch bản một cách tự nhiên.";
    }

    const regenerateText = isRegenerate
      ? "LƯU Ý: Đây là yêu cầu VIẾT LẠI HOÀN TOÀN KỊCH BẢN. Hãy sáng tạo một cốt truyện MỚI HOÀN TOÀN, nhân vật mới hoặc góc nhìn mới khác biệt hẳn so with kịch bản trước, nhưng vẫn bám sát ý tưởng gốc bên dưới."
      : "";

    const promptText = `
Mô tả ý tưởng của người dùng: "${idea}"
${hasProduct ? "Có sản phẩm cụ thể cần xuất hiện trong video." : "Không có sản phẩm riêng biệt."}
${productInstruction}
${regenerateText}

Nhiệm vụ của bạn:
1. Tạo Tên dự án (tiêu đề hấp dẫn, ngắn gọn).
2. Phân tích sản phẩm (nếu có) thành mô tả chi tiết bằng lời.
3. Tạo Danh sách các Nhân vật chính: Tên, tuổi, vai trò/mối quan hệ, và MÔ TẢ NGOẠI HÌNH CHI TIẾT (khuôn mặt, kiểu tóc, dáng người, phong cách trang phục) để phục vụ làm prompt tạo ảnh nhân vật sau này.
4. Viết Kịch bản chi tiết (scriptNarrative) dưới dạng văn xuôi truyền cảm, trình bày như một câu chuyện ngắn có nhịp điệu và phân đoạn rõ ràng. BẮT BUỘC tuân thủ:
   - Tự động ngắt đoạn (thêm 2 lần xuống dòng \\n\\n) khi thay đổi diễn biến, hành động hoặc bối cảnh.
   - Mỗi lời thoại BẮT BUỘC phải nằm riêng trên một dòng, đặt trong dấu ngoặc kép "...", không viết liền vào đoạn văn chính.
   - Mỗi đoạn văn bản không quá 3-4 câu.
   - Trả về Plain Text thuần túy chứa ký tự ngắt dòng \\n\\n, KHÔNG tự ý chèn thẻ HTML (<p>, <br>).
5. Tạo danh sách các Cảnh (Scene): số cảnh, tên cảnh, địa điểm (bối cảnh), nhân vật xuất hiện, tóm tắt diễn biến, và chi tiết thoại & hành động.
`;

    contents.push({ text: promptText });

    const schema = {
      type: Type.OBJECT,
      properties: {
        title: { type: Type.STRING, description: "Tên dự án" },
        productDescription: { type: Type.STRING, description: "Mô tả chi tiết sản phẩm (nếu có)" },
        characters: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              id: { type: Type.STRING },
              name: { type: Type.STRING },
              age: { type: Type.STRING },
              role: { type: Type.STRING },
              appearance: { type: Type.STRING, description: "Mô tả chi tiết khuôn mặt, trang phục, dáng người, phong cách" },
            },
            required: ["name", "age", "role", "appearance"],
          },
        },
        scriptNarrative: { type: Type.STRING, description: "Kịch bản chi tiết dạng văn xuôi, ngắt đoạn \\n\\n rõ ràng (mỗi đoạn 3-4 câu) và lời thoại nằm riêng từng dòng trong ngoặc kép" },
        scenes: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              id: { type: Type.STRING },
              sceneNumber: { type: Type.INTEGER },
              title: { type: Type.STRING },
              location: { type: Type.STRING, description: "Bối cảnh địa điểm của cảnh" },
              charactersPresent: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              summary: { type: Type.STRING },
              dialogueAndAction: { type: Type.STRING },
            },
            required: ["sceneNumber", "title", "location", "charactersPresent", "summary", "dialogueAndAction"],
          },
        },
      },
      required: ["title", "characters", "scriptNarrative", "scenes"],
    };

    const result = await generateJson<any>(contents, schema, undefined, customApiKey);

    // Enrich missing IDs
    result.characters = result.characters.map((c: any, index: number) => ({
      id: c.id || `char_${index + 1}`,
      name: c.name,
      age: c.age || "Mới",
      role: c.role || "Nhân vật",
      appearance: c.appearance,
    }));

    result.scenes = result.scenes.map((s: any, index: number) => ({
      id: s.id || `scene_${index + 1}`,
      sceneNumber: s.sceneNumber || index + 1,
      title: s.title || `Cảnh ${index + 1}`,
      location: s.location || "Không xác định",
      charactersPresent: Array.isArray(s.charactersPresent) ? s.charactersPresent : [],
      summary: s.summary || "",
      dialogueAndAction: s.dialogueAndAction || "",
    }));

    res.json(result);
  } catch (error: any) {
    console.error("Error in /api/generate-script:", error);
    res.status(500).json({ error: error.message || "Không thể tạo kịch bản. Vui lòng thử lại." });
  }
});

// API Route 2: Refine Script based on feedback
app.post("/api/refine-script", async (req, res) => {
  try {
    const { currentData, userRequest, customApiKey } = req.body;

    if (!userRequest) {
      return res.status(400).json({ error: "Vui lòng nhập nội dung muốn điều chỉnh." });
    }

    const promptText = `
Dữ liệu dự án hiện tại:
${JSON.stringify(currentData, null, 2)}

Yêu cầu chỉnh sửa của người dùng: "${userRequest}"

Quy tắc:
- Chỉ sửa đổi đúng những phần liên quan đến yêu cầu của người dùng.
- Giữ nguyên các thông tin không bị ảnh hưởng.
- Nếu chỉnh sửa một nhân vật, cảnh hay tình tiết dẫn đến thay đổi dây chuyền (vd: thứ tự cảnh, tên nhân vật trong kịch bản), hãy cập nhật đồng bộ toàn bộ kịch bản và danh sách cảnh.
- Kịch bản văn xuôi (scriptNarrative) BẮT BUỘC lưu dưới dạng Plain Text với khoảng ngắt đoạn \\n\\n rõ ràng (mỗi đoạn 3-4 câu), mỗi lời thoại nằm riêng trên một dòng trong ngoặc kép "...". KHÔNG dùng thẻ HTML.
`;

    const schema = {
      type: Type.OBJECT,
      properties: {
        title: { type: Type.STRING },
        productDescription: { type: Type.STRING },
        characters: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              id: { type: Type.STRING },
              name: { type: Type.STRING },
              age: { type: Type.STRING },
              role: { type: Type.STRING },
              appearance: { type: Type.STRING },
            },
            required: ["name", "age", "role", "appearance"],
          },
        },
        scriptNarrative: { type: Type.STRING },
        scenes: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              id: { type: Type.STRING },
              sceneNumber: { type: Type.INTEGER },
              title: { type: Type.STRING },
              location: { type: Type.STRING },
              charactersPresent: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              summary: { type: Type.STRING },
              dialogueAndAction: { type: Type.STRING },
            },
            required: ["sceneNumber", "title", "location", "charactersPresent", "summary", "dialogueAndAction"],
          },
        },
      },
      required: ["title", "characters", "scriptNarrative", "scenes"],
    };

    const result = await generateJson<any>([{ text: promptText }], schema, undefined, customApiKey);

    result.characters = result.characters.map((c: any, index: number) => ({
      id: c.id || `char_${index + 1}`,
      name: c.name,
      age: c.age || "",
      role: c.role || "",
      appearance: c.appearance,
    }));

    result.scenes = result.scenes.map((s: any, index: number) => ({
      id: s.id || `scene_${index + 1}`,
      sceneNumber: s.sceneNumber || index + 1,
      title: s.title || `Cảnh ${index + 1}`,
      location: s.location || "",
      charactersPresent: Array.isArray(s.charactersPresent) ? s.charactersPresent : [],
      summary: s.summary || "",
      dialogueAndAction: s.dialogueAndAction || "",
    }));

    res.json(result);
  } catch (error: any) {
    console.error("Error in /api/refine-script:", error);
    res.status(500).json({ error: error.message || "Không thể cập nhật kịch bản." });
  }
});

function removeVietnameseTones(str: string): string {
  if (!str) return '';
  return str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D');
}

function cleanPromptSpacing(str: string): string {
  if (!str) return '';
  return str
    .replace(/\s+/g, ' ')
    .replace(/,\s*,/g, ',')
    .replace(/\.\s*\./g, '.')
    .replace(/,\s*\./g, '.')
    .replace(/\s+([,\.:])/g, '$1')
    .trim();
}

function cleanPromptRedundanciesEn(str: string): string {
  if (!str) return '';
  return str
    .replace(/,?\s*no\s+props?/gi, '')
    .replace(/,?\s*no\s+watermarks?\s*(,?\s*no\s+logos?)?/gi, '')
    .replace(/,?\s*no\s+logos?/gi, '')
    .replace(/,?\s*no\s+text/gi, '');
}

function cleanPromptRedundanciesVi(str: string): string {
  if (!str) return '';
  return str
    .replace(/,?\s*không\s+đạo\s+cụ/gi, '')
    .replace(/,?\s*không\s+watermark\s*(,?\s*không\s+logo)?/gi, '')
    .replace(/,?\s*không\s+logo/gi, '')
    .replace(/,?\s*không\s+chữ/gi, '');
}

function extractAppearanceOnlyEn(promptText: string, charObj?: any): string {
  if (!promptText) {
    return charObj?.appearance || charObj?.description || '';
  }

  let text = promptText;
  text = text.replace(/Style:.*$/i, '').replace(/--ar.*$/i, '');
  text = text.replace(/with a clear text label under feet displaying "[^"]*"/gi, '');
  text = text.replace(/with a clear text label under feet displaying [^\.,]*/gi, '');
  text = text.replace(/A-pose,?\s*full body character reference sheet,?\s*neutral relaxed expression/gi, '');
  text = text.replace(/A-pose,?\s*full body character reference sheet/gi, '');
  text = text.replace(/full body character reference sheet/gi, '');
  text = text.replace(/character reference sheet/gi, '');
  text = text.replace(/A-pose/gi, '');
  text = text.replace(/neutral relaxed expression/gi, '');
  text = text.replace(/neutral expression/gi, '');
  text = text.replace(/plain solid white studio background/gi, '');
  text = text.replace(/plain white studio background/gi, '');
  text = text.replace(/plain solid white background/gi, '');
  text = text.replace(/plain white background/gi, '');
  text = text.replace(/studio background/gi, '');
  text = text.replace(/white background/gi, '');
  text = cleanPromptRedundanciesEn(text);
  text = cleanPromptSpacing(text);
  text = text.replace(/^[\s,.\:-]+/, '').replace(/[\s,.\:-]+$/, '');

  if (!text && charObj) {
    text = charObj.appearance || charObj.description || '';
  }

  return text;
}

function extractAppearanceOnlyVi(promptTextVi: string, charObj?: any): string {
  if (!promptTextVi) {
    return charObj?.appearance || charObj?.description || '';
  }

  let text = promptTextVi;
  text = text.replace(/Phong cách:.*$/i, '').replace(/--ar.*$/i, '');
  text = text.replace(/dưới chân có in nhãn tên "[^"]*"/gi, '');
  text = text.replace(/dưới chân có in nhãn tên [^\.,]*/gi, '');
  text = text.replace(/Tư thế A-pose,?\s*ảnh tham chiếu (nhân vật )?toàn thân,?\s*biểu cảm trung tính thư giãn/gi, '');
  text = text.replace(/Tư thế A-pose,?\s*ảnh tham chiếu (nhân vật )?toàn thân/gi, '');
  text = text.replace(/ảnh tham chiếu (nhân vật )?toàn thân/gi, '');
  text = text.replace(/Tư thế A-pose/gi, '');
  text = text.replace(/A-pose/gi, '');
  text = text.replace(/biểu cảm trung tính thư giãn/gi, '');
  text = text.replace(/biểu cảm trung tính/gi, '');
  text = text.replace(/phông nền trắng trơn studio/gi, '');
  text = text.replace(/phông nền trắng trơn/gi, '');
  text = text.replace(/phông nền trắng/gi, '');
  text = cleanPromptRedundanciesVi(text);
  text = cleanPromptSpacing(text);
  text = text.replace(/^[\s,.\:-]+/, '').replace(/[\s,.\:-]+$/, '');

  if (!text && charObj) {
    text = charObj.appearance || charObj.description || '';
  }

  return text;
}

function formatIndividualPromptServer(ind: any, includeNameTags: boolean, idx: number = 0) {
  const rawName = ind.characterName || `Nhân vật ${idx + 1}`;
  const cleanName = removeVietnameseTones(rawName);

  let promptEn = ind.prompt || '';
  let promptVi = ind.promptVi || '';

  promptEn = cleanPromptRedundanciesEn(promptEn);
  promptVi = cleanPromptRedundanciesVi(promptVi);

  const tagTextEn = `with a clear text label under feet displaying "${cleanName}"`;
  const tagTextVi = `dưới chân có in nhãn tên "${cleanName}"`;

  if (includeNameTags) {
    if (/with a clear text label under feet displaying "[^"]*"/i.test(promptEn)) {
      promptEn = promptEn.replace(/with a clear text label under feet displaying "[^"]*"/gi, tagTextEn);
    } else if (/plain white background/i.test(promptEn)) {
      promptEn = promptEn.replace(/plain white background/i, `plain white background ${tagTextEn}`);
    } else if (/Style:/i.test(promptEn)) {
      promptEn = promptEn.replace(/Style:/i, `${tagTextEn}. Style:`);
    } else if (/--ar/i.test(promptEn)) {
      promptEn = promptEn.replace(/--ar/i, `${tagTextEn}, --ar`);
    } else {
      promptEn = `${promptEn.trim()} ${tagTextEn}.`;
    }

    if (/dưới chân có in nhãn tên "[^"]*"/i.test(promptVi)) {
      promptVi = promptVi.replace(/dưới chân có in nhãn tên "[^"]*"/gi, tagTextVi);
    } else if (/phông nền trắng trơn/i.test(promptVi)) {
      promptVi = promptVi.replace(/phông nền trắng trơn/i, `phông nền trắng trơn ${tagTextVi}`);
    } else if (/Phong cách:/i.test(promptVi)) {
      promptVi = promptVi.replace(/Phong cách:/i, `${tagTextVi}. Phong cách:`);
    } else if (/--ar/i.test(promptVi)) {
      promptVi = promptVi.replace(/--ar/i, `${tagTextVi}, --ar`);
    } else {
      promptVi = `${promptVi.trim()} ${tagTextVi}.`;
    }
  } else {
    promptEn = promptEn
      .replace(/with a clear text label under feet displaying "[^"]*"/gi, '')
      .replace(/with a clear text label under feet displaying [^\.,]*/gi, '')
      .replace(/with a clear text label under feet/gi, '');
    promptVi = promptVi
      .replace(/dưới chân có in nhãn tên "[^"]*"/gi, '')
      .replace(/dưới chân có in nhãn tên [^\.,]*/gi, '')
      .replace(/dưới chân có in nhãn tên/gi, '')
      .replace(/có in nhãn tên "[^"]*"/gi, '')
      .replace(/có in nhãn tên [^\.,]*/gi, '')
      .replace(/có in nhãn tên/gi, '');
  }

  promptEn = cleanPromptSpacing(promptEn);
  promptVi = cleanPromptSpacing(promptVi);

  return {
    ...ind,
    prompt: promptEn,
    promptVi: promptVi,
  };
}

function cleanMultilinePromptSpacing(str: string): string {
  if (!str) return '';
  return str
    .split('\n')
    .map((line) =>
      line
        .replace(/[ \t]+/g, ' ')
        .replace(/,\s*,/g, ',')
        .replace(/\.\s*\./g, '.')
        .replace(/,\s*\./g, '.')
        .replace(/\s+([,\.:])/g, '$1')
        .trim()
    )
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function buildGroupCharacterPrompt(params: {
  characters: any[];
  individualCharacterPrompts: any[];
  style: string;
  includeNameTags?: boolean;
}): { prompt: string; promptVi: string } {
  const { characters, individualCharacterPrompts, style, includeNameTags = false } = params;

  if (!individualCharacterPrompts || individualCharacterPrompts.length === 0) {
    return { prompt: '', promptVi: '' };
  }

  const charCount = individualCharacterPrompts.length;

  const indListEn = individualCharacterPrompts
    .map((ind: any, idx: number) => {
      const charObj = (characters || []).find((c: any) => c.id === ind.characterId || c.name === ind.characterName);
      const rawName = ind.characterName || charObj?.name || `Character ${idx + 1}`;
      const appearanceEn = extractAppearanceOnlyEn(ind.prompt || '', charObj);

      return `${idx + 1}. ${rawName}: ${appearanceEn}`;
    })
    .join('\n\n');

  const namesListCleanEn = individualCharacterPrompts
    .map((ind: any) => `"${removeVietnameseTones(ind.characterName || '')}"`)
    .join(', ');

  const promptEn = `Group character reference sheet featuring all ${charCount} characters standing side by side in a single line:\n\n${indListEn}\n\nAll characters standing in A-pose full body shot from head to toe, facing camera, neutral relaxed expression, plain solid white studio background.${
    includeNameTags
      ? ` Each character has a clear text label under their feet displaying their name: ${namesListCleanEn}.`
      : ``
  }\n\nStyle: ${style}, --ar 16:9`;

  const indListVi = individualCharacterPrompts
    .map((ind: any, idx: number) => {
      const charObj = (characters || []).find((c: any) => c.id === ind.characterId || c.name === ind.characterName);
      const rawName = ind.characterName || charObj?.name || `Nhân vật ${idx + 1}`;
      const appearanceVi = extractAppearanceOnlyVi(ind.promptVi || '', charObj);

      return `${idx + 1}. ${rawName}: ${appearanceVi}`;
    })
    .join('\n\n');

  const namesListCleanVi = individualCharacterPrompts
    .map((ind: any) => `"${removeVietnameseTones(ind.characterName || '')}"`)
    .join(', ');

  const promptVi = `Ảnh tham chiếu gộp cho tất cả ${charCount} nhân vật đứng hàng ngang:\n\n${indListVi}\n\nTất cả nhân vật đứng ở tư thế A-pose toàn thân từ đầu đến chân, nhìn thẳng máy ảnh, biểu cảm trung tính thư giãn, phông nền trắng trơn studio.${
    includeNameTags
      ? ` Dưới chân mỗi nhân vật có in nhãn tên rõ ràng: ${namesListCleanVi}.`
      : ``
  }\n\nPhong cách: ${style}, --ar 16:9`;

  return {
    prompt: cleanMultilinePromptSpacing(promptEn),
    promptVi: cleanMultilinePromptSpacing(promptVi),
  };
}

// API Route 3: Generate Reference Prompts (Character Ref & Environment Ref)
app.post("/api/generate-reference-prompts", async (req, res) => {
  try {
    const { characters, scenes, style = "Hiện thực", aspectRatio = "9:16", includeNameTags = false, customApiKey } = req.body;

    const promptText = `
Danh sách nhân vật:
${JSON.stringify(characters, null, 2)}

Danh sách cảnh & địa điểm:
${JSON.stringify(scenes, null, 2)}

Phong cách hình ảnh: "${style}"
Tỉ lệ khung hình: "${aspectRatio}"

Nhiệm vụ của bạn: Tạo prompt tham chiếu hình ảnh cho dự án theo chuẩn SONG NGỮ ANH - VIỆT:

1. Prompt ảnh mẫu riêng cho TỪNG nhân vật (Individual Character Prompts):
   - Với MỖI nhân vật trong danh sách nhân vật ở trên, tạo 1 prompt ảnh mẫu riêng mô tả nhân vật đó.
   - 'prompt' (tiếng Anh): Tiếng Anh chuẩn, tư thế A-pose toàn thân, phông nền trắng trơn studio. BẮT BUỘC kết thúc bằng: "A-pose, full body character reference sheet, neutral relaxed expression, plain white background. Style: ${style}, --ar ${aspectRatio}".
   - 'promptVi' (tiếng Việt): Bản dịch tiếng Việt sát nghĩa tương ứng để hiển thị trên UI cho người dùng. BẮT BUỘC kết thúc bằng: "Tư thế A-pose, ảnh tham chiếu nhân vật toàn thân, biểu cảm trung tính thư giãn, phông nền trắng trơn. Phong cách: ${style}, --ar ${aspectRatio}".

2. Prompt ảnh môi trường (Environment Reference Prompts) cho mỗi địa điểm DUY NHẤT:
   - Nếu nhiều cảnh chung 1 địa điểm, chỉ sinh 1 prompt môi trường cho địa điểm đó.
   - 'prompt' (tiếng Anh): Mô tả bối cảnh góc rộng. BẮT BUỘC: Không người, không động vật, không chữ. Kết thúc bằng: "Style: ${style}, --ar ${aspectRatio}".
   - 'promptVi' (tiếng Việt): Bản dịch tiếng Việt sát nghĩa tương ứng để hiển thị trên UI cho người dùng.
`;

    const schema = {
      type: Type.OBJECT,
      properties: {
        individualCharacterPrompts: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              characterId: { type: Type.STRING },
              characterName: { type: Type.STRING },
              prompt: { type: Type.STRING, description: "Prompt tiếng Anh riêng cho nhân vật" },
              promptVi: { type: Type.STRING, description: "Bản dịch tiếng Việt hiển thị UI" },
            },
            required: ["characterName", "prompt", "promptVi"],
          },
        },
        environmentPrompts: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              id: { type: Type.STRING },
              location: { type: Type.STRING },
              prompt: { type: Type.STRING, description: "Prompt tiếng Anh bối cảnh" },
              promptVi: { type: Type.STRING, description: "Bản dịch tiếng Việt hiển thị UI" },
            },
            required: ["location", "prompt", "promptVi"],
          },
        },
      },
      required: ["individualCharacterPrompts", "environmentPrompts"],
    };

    const result = await generateJson<any>([{ text: promptText }], schema, undefined, customApiKey);

    const shouldIncludeTags = Boolean(includeNameTags);

    result.individualCharacterPrompts = (result.individualCharacterPrompts || []).map((ic: any, index: number) => {
      const formatted = formatIndividualPromptServer(
        {
          characterId: ic.characterId || characters[index]?.id || `char_${index + 1}`,
          characterName: ic.characterName || characters[index]?.name || `Nhân vật ${index + 1}`,
          prompt: ic.prompt || "",
          promptVi: ic.promptVi || "",
        },
        shouldIncludeTags,
        index
      );
      return formatted;
    });

    result.environmentPrompts = (result.environmentPrompts || []).map((e: any, index: number) => ({
      id: e.id || `env_${index + 1}`,
      location: e.location || "Địa điểm",
      prompt: e.prompt || "",
      promptVi: e.promptVi || "",
    }));

    // Synthesize group character prompt deterministically
    const groupRes = buildGroupCharacterPrompt({
      characters,
      individualCharacterPrompts: result.individualCharacterPrompts,
      style,
      includeNameTags: shouldIncludeTags,
    });

    result.characterReferencePrompt = groupRes.prompt;
    result.characterReferencePromptVi = groupRes.promptVi;

    res.json(result);
  } catch (error: any) {
    console.error("Error in /api/generate-reference-prompts:", error);
    res.status(500).json({ error: error.message || "Không thể tạo prompt tham chiếu." });
  }
});

// API Route 4: Generate Scene Prompts (Khối A: Initial Frame Image Prompt, Khối B: Image-to-Video Prompt)
app.post("/api/generate-scene-prompts", async (req, res) => {
  try {
    const {
      scenes,
      characters,
      style = "Hiện thực",
      aspectRatio = "9:16",
      characterReferencePrompt,
      environmentPrompts,
      productDescription,
      customApiKey,
    } = req.body;

    const promptText = `
Kịch bản từng cảnh:
${JSON.stringify(scenes, null, 2)}

Mô tả nhân vật gốc:
${JSON.stringify(characters, null, 2)}

Prompt tham chiếu nhân vật:
${characterReferencePrompt || "N/A"}

Prompt môi trường:
${JSON.stringify(environmentPrompts || [], null, 2)}

Mô tả sản phẩm (nếu có):
${productDescription || "Không có"}

Phong cách hình ảnh chọn: "${style}"
Tỉ lệ khung hình: "${aspectRatio}"

Nhiệm vụ của bạn: Tạo thẻ prompt cho từng cảnh trong kịch bản. Mỗi cảnh gồm đúng 2 khối:

--- KHỐI A: Prompt ảnh khởi đầu của cảnh (Initial Frame Image Prompt) ---
- Đây là prompt tạo ảnh tĩnh cho khung hình đầu tiên của cảnh (để dán vào Midjourney/Ideogram).
- Vì chưa có ảnh tham chiếu khi tạo ảnh này, prompt PHẢI tự chứa đầy đủ:
  1. Rút gọn mô tả ngoại hình nhân vật xuất hiện trong cảnh này (đủ để nhận diện đúng khuôn mặt/trang phục).
  2. Rút gọn mô tả bối cảnh địa điểm của cảnh.
  3. Mô tả tư thế, hành động, biểu cảm ngay tại KHOẢNH KHẮC MỞ ĐẦU cảnh (không tả cả quá trình).
  4. Nếu cảnh có sản phẩm, mô tả vị trí/xuất hiện của sản phẩm.
  5. Phong cách "${style}" và tỉ lệ "--ar ${aspectRatio}".

--- KHỐI B: Prompt video của cảnh (Image-to-Video Prompt) ---
- Đây là prompt dán cùng với ảnh vừa tạo (Khối A) vào các công cụ AI Video (Kling, Runway, Luma, Pika...).
- NGUYÊN TẮC BẮT BUỘC DÀNH CHO KHỐI B:
  1. 'videoPrompt' (tiếng Anh): Viết bằng tiếng Anh chuẩn, MỘT đoạn văn xuôi liền mạch duy nhất mô tả đầy đủ 4 thành phần: hành động, chuyển động, biểu cảm, VÀ LỜI THOẠI của nhân vật — lấy đúng lời thoại đã có trong trường dialogueAndAction của cảnh đó (dữ liệu đầu vào), đặt lời thoại vào đúng vị trí xảy ra trong diễn biến, dùng định dạng dẫn lời tự nhiên (ví dụ: character says: "..." hoặc while saying: "...") — KHÔNG được bỏ qua lời thoại nếu dữ liệu cảnh đó đã có sẵn. KHÔNG chia giây/shot, KHÔNG lặp lại mô tả ngoại hình hay bối cảnh.
  2. 'videoPromptVi' (tiếng Việt): Bản dịch tiếng Việt sát nghĩa tương ứng của 'videoPrompt' để hiển thị UI.

--- TRƯỜNG "LOCATION" CỦA MỖI CẢNH ---
- Trường "location" của mỗi cảnh PHẢI lấy nguyên văn (copy chính xác, không diễn giải lại) một trong các giá trị "location" đã có sẵn trong danh sách environmentPrompts được truyền vào — không được tự đặt tên khác cho cùng một địa điểm.
`;

    const schema = {
      type: Type.OBJECT,
      properties: {
        scenePrompts: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              sceneNumber: { type: Type.INTEGER },
              sceneTitle: { type: Type.STRING },
              location: { type: Type.STRING, description: "Địa điểm lấy nguyên văn từ environmentPrompts" },
              charactersPresent: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              initialFramePrompt: { type: Type.STRING, description: "Khối A - Prompt ảnh khởi đầu (tiếng Anh)" },
              initialFramePromptVi: { type: Type.STRING, description: "Khối A - Bản dịch tiếng Việt hiển thị UI" },
              videoPrompt: { type: Type.STRING, description: "Khối B - Prompt video image-to-video (tiếng Anh)" },
              videoPromptVi: { type: Type.STRING, description: "Khối B - Bản dịch tiếng Việt hiển thị UI" },
            },
            required: ["sceneNumber", "sceneTitle", "initialFramePrompt", "initialFramePromptVi", "videoPrompt", "videoPromptVi"],
          },
        },
      },
      required: ["scenePrompts"],
    };

    const result = await generateJson<any>([{ text: promptText }], schema, undefined, customApiKey);

    if (result && Array.isArray(result.scenePrompts) && Array.isArray(environmentPrompts)) {
      const validLocations = environmentPrompts.map((e: any) => e.location).filter(Boolean);
      if (validLocations.length > 0) {
        result.scenePrompts = result.scenePrompts.map((sp: any) => {
          if (sp.location) {
            const exactMatch = validLocations.find((loc: string) => loc === sp.location);
            if (exactMatch) {
              sp.location = exactMatch;
            } else {
              const lowerSpLoc = String(sp.location).trim().toLowerCase();
              const fuzzyMatch = validLocations.find((loc: string) => {
                const lowerLoc = String(loc).trim().toLowerCase();
                if (lowerLoc === lowerSpLoc) return true;
                if (lowerSpLoc.length >= 3 && lowerLoc.includes(lowerSpLoc)) return true;
                if (lowerLoc.length >= 3 && lowerSpLoc.includes(lowerLoc)) return true;
                return false;
              });
              if (fuzzyMatch) {
                sp.location = fuzzyMatch;
              }
            }
          }
          return sp;
        });
      }
    }

    res.json(result);
  } catch (error: any) {
    console.error("Error in /api/generate-scene-prompts:", error);
    res.status(500).json({ error: error.message || "Không thể tạo prompt từng cảnh." });
  }
});

// API Route 5: Refine individual prompt
app.post("/api/refine-prompt", async (req, res) => {
  try {
    const { currentPromptText, instruction, context, customApiKey } = req.body;

    const promptText = `
Prompt hiện tại:
"${currentPromptText || ""}"

Ngữ cảnh:
${JSON.stringify(context || {}, null, 2)}

Yêu cầu sửa đổi: "${instruction || "Hãy tạo một phiên bản viết lại khác linh hoạt, độc đáo và tối ưu hơn dựa trên ngữ cảnh kịch bản đã có."}"

Hãy viết lại prompt đạt chất lượng tối ưu nhất theo đúng các quy tắc prompt tạo ảnh/video ngắn, áp dụng yêu cầu sửa đổi của người dùng.
Trả về định dạng JSON { "newPrompt": "..." }.
`;

    const schema = {
      type: Type.OBJECT,
      properties: {
        newPrompt: { type: Type.STRING },
      },
      required: ["newPrompt"],
    };

    const result = await generateJson<any>([{ text: promptText }], schema, undefined, customApiKey);
    res.json(result);
  } catch (error: any) {
    console.error("Error in /api/refine-prompt:", error);
    res.status(500).json({ error: error.message || "Không thể viết lại prompt." });
  }
});

// API Route 6: Rewrite scene block (Khối A - Image or Khối B - Video) automatically
app.post("/api/rewrite-scene-block", async (req, res) => {
  try {
    const { scenePrompt, blockType, style = "Hiện thực", aspectRatio = "9:16", characters = [], customApiKey } = req.body;

    if (!scenePrompt || !blockType) {
      return res.status(400).json({ error: "Thiếu thông tin cảnh hoặc loại khối." });
    }

    let promptInstructions = "";
    if (blockType === "A") {
      promptInstructions = `
Tạo một phiên bản MỚI HOÀN TOÀN cho KHỐI A (Prompt ảnh tĩnh khởi đầu cảnh).
Dữ liệu cảnh:
- Cảnh ${scenePrompt.sceneNumber}: ${scenePrompt.sceneTitle}
- Địa điểm: ${scenePrompt.location}
- Nhân vật có mặt: ${(scenePrompt.charactersPresent || []).join(", ")}
- Prompt hiện tại: "${scenePrompt.initialFramePrompt}"
- Danh sách nhân vật gốc: ${JSON.stringify(characters, null, 2)}
- Phong cách: "${style}", Tỉ lệ: "${aspectRatio}"

Yêu cầu cho Khối A:
1. Tạo prompt ảnh tĩnh cho khung hình đầu tiên của cảnh.
2. Tự bao gồm rút gọn ngoại hình nhân vật + bối cảnh địa điểm + tư thế/biểu cảm tại khoảnh khắc mở đầu.
3. Phong cách "${style}" và tỉ lệ "--ar ${aspectRatio}".
`;
    } else {
      promptInstructions = `
Tạo một phiên bản MỚI HOÀN TOÀN cho KHỐI B (Prompt video Image-to-Video).
Dữ liệu cảnh:
- Cảnh ${scenePrompt.sceneNumber}: ${scenePrompt.sceneTitle}
- Địa điểm: ${scenePrompt.location}
- Nhân vật có mặt: ${(scenePrompt.charactersPresent || []).join(", ")}
- Prompt video hiện tại: "${scenePrompt.videoPrompt}"

Yêu cầu cho Khối B:
1. Viết thành MỘT đoạn văn xuôi liền mạch duy nhất tả toàn bộ diễn biến hành động của cảnh từ đầu đến cuối.
2. Không chia giây, không chia shot, không tả camera gượng ép.
3. KHÔNG mô tả lại ngoại hình hay bối cảnh địa điểm (vì đã có ảnh tham chiếu Khối A).
4. Chỉ giữ lại: hành động, chuyển động cơ thể, biểu cảm và lời thoại đồng bộ.
`;
    }

    const schema = {
      type: Type.OBJECT,
      properties: {
        newPrompt: { type: Type.STRING },
      },
      required: ["newPrompt"],
    };

    const result = await generateJson<any>([{ text: promptInstructions }], schema, undefined, customApiKey);
    res.json(result);
  } catch (error: any) {
    console.error("Error in /api/rewrite-scene-block:", error);
    res.status(500).json({ error: error.message || "Không thể sinh lại prompt cảnh." });
  }
});

// API Route 7: Generate Random Idea
app.post("/api/generate-random-idea", async (req, res) => {
  try {
    const { genre, customApiKey } = req.body;
    const currentGenre = genre || "Lãng mạn, ngôn tình, ngọt ngào";
    const promptText = `Hãy đóng vai nhà sáng tạo nội dung, tự tạo 1 ý tưởng kịch bản video ngắn độc đáo thuộc thể loại ${currentGenre} dưới 50 từ. Ý tưởng mới mẻ, tự nhiên, không nhồi từ khóa. Trả về định dạng JSON { "idea": "..." }.`;

    const schema = {
      type: Type.OBJECT,
      properties: {
        idea: { type: Type.STRING, description: "Ý tưởng kịch bản video ngắn dưới 50 từ" },
      },
      required: ["idea"],
    };

    const result = await generateJson<any>([{ text: promptText }], schema, undefined, customApiKey);
    res.json(result);
  } catch (error: any) {
    console.error("Error in /api/generate-random-idea:", error);
    res.status(500).json({ error: error.message || "Không thể sinh ý tưởng ngẫu nhiên." });
  }
});

// Vite Middleware setup for dev vs production
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
