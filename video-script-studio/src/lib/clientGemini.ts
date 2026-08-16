// --- LOCAL STORAGE API KEY MANAGEMENT ---
export function getStoredApiKey(): string {
  try {
    return (localStorage.getItem('gemini_api_key') || '').trim();
  } catch (e) {
    console.warn('LocalStorage not available:', e);
    return '';
  }
}

export function saveApiKey(key: string): void {
  const trimmed = (key || '').trim();
  try {
    if (trimmed) {
      localStorage.setItem('gemini_api_key', trimmed);
    } else {
      localStorage.removeItem('gemini_api_key');
    }
  } catch (e) {
    console.warn('LocalStorage save failed:', e);
  }
}

export function getEffectiveApiKey(): string {
  return getStoredApiKey();
}

async function callGeminiJson(promptText: string, imageBase64: string | null = null, systemInstructionText: string | null = null) {
  const apiKey = getEffectiveApiKey();
  if (!apiKey) {
    throw new Error('Chưa có Gemini API Key. Vui lòng bấm vào biểu tượng 🔑 ở góc trên bên phải để nhập API Key.');
  }

  const models = ['gemini-3.6-flash', 'gemini-3.1-flash-lite', 'gemini-flash-latest'];
  let lastError: any = null;

  for (const model of models) {
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey.trim()}`;

      const parts: any[] = [];
      if (imageBase64) {
        const match = imageBase64.match(/^data:(image\/[a-zA-Z0-9\+\-\.]+);base64,(.+)$/);
        if (match) {
          parts.push({
            inlineData: {
              mimeType: match[1],
              data: match[2],
            },
          });
        }
      }
      parts.push({ text: promptText });

      const requestBody: any = {
        contents: [{ parts }],
        generationConfig: {
          temperature: 0.7,
          responseMimeType: 'application/json',
        },
      };

      if (systemInstructionText) {
        requestBody.systemInstruction = {
          parts: [{ text: systemInstructionText }],
        };
      }

      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(requestBody),
      });

      if (!res.ok) {
        const errorJson = await res.json().catch(() => ({}));
        const errMsg = errorJson.error?.message || `Lỗi HTTP ${res.status}`;
        throw new Error(errMsg);
      }

      const data = await res.json();
      const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!rawText) {
        throw new Error(`[${model}] Phản hồi từ Gemini không có nội dung văn bản.`);
      }

      let cleaned = rawText.trim();
      if (cleaned.startsWith('```json')) {
        cleaned = cleaned.replace(/^```json\s*/i, '').replace(/\s*```$/, '');
      } else if (cleaned.startsWith('```')) {
        cleaned = cleaned.replace(/^```\s*/, '').replace(/\s*```$/, '');
      }

      return JSON.parse(cleaned);
    } catch (err) {
      lastError = err;
      console.warn(`Attempt with ${model} failed:`, err);
    }
  }

  const errStr = String(lastError?.message || lastError || '');
  if (errStr.includes('429') || errStr.includes('RESOURCE_EXHAUSTED') || errStr.includes('Quota exceeded') || errStr.includes('limit: 20')) {
    throw new Error('Lượt gọi AI miễn phí tạm thời quá tải (Quota limit 429). Vui lòng thử lại sau 30-60 giây hoặc nhấn biểu tượng 🔑 ở góc trên bên phải để nhập API Key Gemini cá nhân của bạn.');
  }

  throw lastError || new Error('Không thể kết nối đến Gemini API. Vui lòng thử lại.');
}

export async function generateRandomIdeaClient(genre?: string): Promise<string> {
  const customApiKey = getStoredApiKey();
  const currentGenre = genre || "Lãng mạn, ngôn tình, ngọt ngào";
  try {
    const res = await fetch('/api/generate-random-idea', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ genre: currentGenre, customApiKey }),
    });
    if (res.ok) {
      const data = await res.json();
      if (data.idea) return data.idea;
    }
  } catch (err) {
    console.warn('Server endpoint /api/generate-random-idea failed, falling back to client call:', err);
  }

  const promptText = `Hãy đóng vai nhà sáng tạo nội dung, tự tạo 1 ý tưởng kịch bản video ngắn độc đáo thuộc thể loại ${currentGenre} dưới 50 từ. Ý tưởng mới mẻ, tự nhiên, không nhồi từ khóa.

### CẤU TRÚC JSON ĐẦU RA
{
  "idea": "Ý tưởng kịch bản video..."
}`;
  const result = await callGeminiJson(promptText);
  return result.idea || '';
}

export async function generateScriptClient(params: any) {
  const customApiKey = getStoredApiKey();
  try {
    const res = await fetch('/api/generate-script', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...params, customApiKey }),
    });
    if (res.ok) {
      return await res.json();
    }
  } catch (err) {
    console.warn('Server endpoint /api/generate-script failed, falling back to client call:', err);
  }

  const { idea, hasProduct, productImage, isRegenerate } = params;
  const promptText = `
### DỮ LIỆU ĐẦU VÀO
- Ý tưởng gốc: "${idea}"
- Sản phẩm đính kèm: ${hasProduct ? "Có sản phẩm xuất hiện trong video." : "Không có."} ${hasProduct && productImage ? "(Có ảnh sản phẩm)." : ""}
${isRegenerate ? "- YÊU CẦU LÀM MỚI: Viết cốt truyện & tuyến nhân vật MỚI HOÀN TOÀN so với kịch bản cũ, bám sát ý tưởng gốc." : ""}

### NHIỆM VỤ
1. Tiêu đề (title): Tên dự án hấp dẫn, ngắn gọn.
2. Nhân vật (characters): Khai báo danh sách nhân vật (id, name, age, role, appearance, personality).
3. Kịch bản văn xuôi (scriptNarrative): Viết văn bản tường thuật dưới dạng câu chuyện ngắn truyền cảm, phân đoạn nhịp nhàng. BẮT BUỘC tuân thủ:
   - Tự động ngắt đoạn (thêm 2 lần xuống dòng \n\n) khi thay đổi diễn biến, hành động hoặc bối cảnh.
   - Mỗi lời thoại BẮT BUỘC nằm riêng trên một dòng, đặt trong dấu ngoặc kép "...", không viết liền vào đoạn văn chính.
   - Mỗi đoạn văn bản không quá 3-4 câu.
   - Trả về Plain Text thuần túy chứa ký tự \n\n, KHÔNG chèn thẻ HTML (<p>, <br>).
4. Cảnh phim (scenes): Phân chia kịch bản thành danh sách cảnh.

### CẤU TRÚC JSON ĐẦU RA
{
  "title": "Tên dự án",
  "characters": [
    {
      "id": "char_1",
      "name": "Tên nhân vật",
      "age": "25",
      "role": "Vai chính",
      "appearance": "Mô tả ngoại hình...",
      "personality": "Tính cách..."
    }
  ],
  "scriptNarrative": "Kịch bản văn xuôi liền mạch...",
  "scenes": [
    {
      "id": "scene_1",
      "sceneNumber": 1,
      "title": "Tiêu đề cảnh",
      "location": "Địa điểm",
      "charactersPresent": ["Tên nhân vật"],
      "summary": "Tóm tắt cảnh",
      "dialogueAndAction": "Lời thoại và hành động"
    }
  ]
}
`;
  const result = await callGeminiJson(promptText, productImage ? (typeof productImage === 'string' ? productImage : productImage.dataUrl) : null);
  if (result.characters) {
    result.characters = result.characters.map((c: any, index: number) => ({
      id: c.id || `char_${index + 1}`,
      name: c.name || `Nhân vật ${index + 1}`,
      age: c.age || "25 tuổi",
      role: c.role || "Chính",
      appearance: c.appearance || "",
    }));
  }
  if (result.scenes) {
    result.scenes = result.scenes.map((s: any, index: number) => ({
      id: s.id || `scene_${index + 1}`,
      sceneNumber: s.sceneNumber || index + 1,
      title: s.title || `Cảnh ${index + 1}`,
      location: s.location || "Địa điểm",
      charactersPresent: Array.isArray(s.charactersPresent) ? s.charactersPresent : [],
      summary: s.summary || "",
      dialogueAndAction: s.dialogueAndAction || "",
    }));
  }
  return result;
}

export async function refineScriptClient(params: any) {
  const customApiKey = getStoredApiKey();
  try {
    const res = await fetch('/api/refine-script', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...params, customApiKey }),
    });
    if (res.ok) {
      return await res.json();
    }
  } catch (err) {
    console.warn('Server endpoint /api/refine-script failed, falling back to client call:', err);
  }

  const { currentData, userRequest } = params;
  const promptText = `
Kịch bản hiện tại:
${JSON.stringify(currentData, null, 2)}

Yêu cầu chỉnh sửa:
"${userRequest}"

Nhiệm vụ: Cập nhật kịch bản theo yêu cầu người dùng, giữ nguyên định dạng JSON (title, characters, scriptNarrative, scenes).
- Kịch bản văn xuôi (scriptNarrative) BẮT BUỘC lưu dưới dạng Plain Text với khoảng ngắt đoạn \n\n rõ ràng (mỗi đoạn 3-4 câu), mỗi lời thoại nằm riêng trên một dòng trong ngoặc kép "...". KHÔNG chèn thẻ HTML.
`;
  const result = await callGeminiJson(promptText);
  if (result.characters) {
    result.characters = result.characters.map((c: any, index: number) => ({
      id: c.id || `char_${index + 1}`,
      name: c.name,
      age: c.age || "",
      role: c.role || "",
      appearance: c.appearance,
    }));
  }
  if (result.scenes) {
    result.scenes = result.scenes.map((s: any, index: number) => ({
      id: s.id || `scene_${index + 1}`,
      sceneNumber: s.sceneNumber || index + 1,
      title: s.title || `Cảnh ${index + 1}`,
      location: s.location || "",
      charactersPresent: Array.isArray(s.charactersPresent) ? s.charactersPresent : [],
      summary: s.summary || "",
      dialogueAndAction: s.dialogueAndAction || "",
    }));
  }
  return result;
}

export function removeVietnameseTones(str: string): string {
  if (!str) return '';
  return str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D');
}

export function cleanPromptSpacing(str: string): string {
  if (!str) return '';
  return str
    .replace(/\s+/g, ' ')
    .replace(/,\s*,/g, ',')
    .replace(/\.\s*\./g, '.')
    .replace(/,\s*\./g, '.')
    .replace(/\s+([,\.:])/g, '$1')
    .trim();
}

export function cleanPromptRedundanciesEn(str: string): string {
  if (!str) return '';
  return str
    .replace(/,?\s*no\s+props?/gi, '')
    .replace(/,?\s*no\s+watermarks?\s*(,?\s*no\s+logos?)?/gi, '')
    .replace(/,?\s*no\s+logos?/gi, '')
    .replace(/,?\s*no\s+text/gi, '');
}

export function cleanPromptRedundanciesVi(str: string): string {
  if (!str) return '';
  return str
    .replace(/,?\s*không\s+đạo\s+cụ/gi, '')
    .replace(/,?\s*không\s+watermark\s*(,?\s*không\s+logo)?/gi, '')
    .replace(/,?\s*không\s+logo/gi, '')
    .replace(/,?\s*không\s+chữ/gi, '');
}

export function extractAppearanceOnlyEn(promptText: string, charObj?: any): string {
  if (!promptText) {
    return charObj?.appearance || charObj?.description || '';
  }

  let text = promptText;
  text = text.replace(/Style:.*$/i, '').replace(/--ar.*$/i, '');
  text = text.replace(/with a clear text label under (their )?feet displaying "[^"]*"/gi, '');
  text = text.replace(/with a clear text label under (their )?feet displaying [^\.,]*/gi, '');
  text = text.replace(/with a clear text label under (their )?feet/gi, '');
  text = text.replace(/with (a )?text label under (their )?feet/gi, '');
  text = text.replace(/text label under (their )?feet/gi, '');
  text = text.replace(/Each character has a clear text label under their feet displaying their name: [^\.]*\.?/gi, '');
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

export function extractAppearanceOnlyVi(promptTextVi: string, charObj?: any): string {
  if (!promptTextVi) {
    return charObj?.appearance || charObj?.description || '';
  }

  let text = promptTextVi;
  text = text.replace(/Phong cách:.*$/i, '').replace(/--ar.*$/i, '');
  text = text.replace(/dưới chân có in nhãn tên "[^"]*"/gi, '');
  text = text.replace(/dưới chân có in nhãn tên [^\.,]*/gi, '');
  text = text.replace(/dưới chân có in nhãn tên/gi, '');
  text = text.replace(/có in nhãn tên "[^"]*"/gi, '');
  text = text.replace(/có in nhãn tên [^\.,]*/gi, '');
  text = text.replace(/có in nhãn tên/gi, '');
  text = text.replace(/Dưới chân mỗi nhân vật có in nhãn tên rõ ràng: [^\.]*\.?/gi, '');
  text = text.replace(/dưới chân mỗi nhân vật có in nhãn tên rõ ràng: [^\.]*\.?/gi, '');
  text = text.replace(/có in nhãn tên rõ ràng: [^\.]*\.?/gi, '');
  text = text.replace(/có nhãn tên rõ ràng: [^\.]*\.?/gi, '');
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

export function formatIndividualPrompt(ind: any, includeNameTags: boolean, idx: number = 0) {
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

export function cleanMultilinePromptSpacing(str: string): string {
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

export function buildGroupCharacterPrompt(params: {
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

export async function generateReferencePromptsClient(params: any) {
  const customApiKey = getStoredApiKey();
  const includeNameTags = Boolean(params.includeNameTags);
  try {
    const res = await fetch('/api/generate-reference-prompts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...params, includeNameTags, customApiKey }),
    });
    if (res.ok) {
      return await res.json();
    }
  } catch (err) {
    console.warn('Server endpoint /api/generate-reference-prompts failed, falling back to client call:', err);
  }

  const { characters, scenes, style, aspectRatio } = params;
  const promptText = `
### DỮ LIỆU ĐẦU VÀO
- Danh sách nhân vật: ${JSON.stringify(characters, null, 2)}
- Danh sách cảnh: ${JSON.stringify(scenes, null, 2)}
- Phong cách hình ảnh: "${style}"
- Tỉ lệ khung hình: "${aspectRatio}"

### QUY TẮC BẮT BUỘC
1. ĐỊNH DẠNG SONG NGỮ ANH - VIỆT.
2. KHÓA NGOẠI HÌNH TRUNG LẬP TỪNG NHÂN VẬT (INDIVIDUAL CHARACTER PROMPTS).
3. PROMPT MÔI TRƯỜNG (ENVIRONMENT PROMPTS).

### CẤU TRÚC JSON ĐẦU RA
{
  "individualCharacterPrompts": [
    {
      "characterId": "char_1",
      "characterName": "Tên nhân vật",
      "prompt": "English prompt...",
      "promptVi": "Bản dịch tiếng Việt..."
    }
  ],
  "environmentPrompts": [
    {
      "id": "env_1",
      "location": "Địa điểm",
      "prompt": "English environment prompt...",
      "promptVi": "Bản dịch tiếng Việt..."
    }
  ]
}
`;
  const result = await callGeminiJson(promptText);
  if (result.individualCharacterPrompts) {
    result.individualCharacterPrompts = result.individualCharacterPrompts.map((ic: any, index: number) =>
      formatIndividualPrompt(
        {
          characterId: ic.characterId || characters[index]?.id || `char_${index + 1}`,
          characterName: ic.characterName || characters[index]?.name || `Nhân vật ${index + 1}`,
          prompt: ic.prompt || "",
          promptVi: ic.promptVi || "",
        },
        includeNameTags,
        index
      )
    );
  }
  if (result.environmentPrompts) {
    result.environmentPrompts = result.environmentPrompts.map((e: any, index: number) => ({
      id: e.id || `env_${index + 1}`,
      location: e.location || "Địa điểm",
      prompt: e.prompt || "",
      promptVi: e.promptVi || "",
    }));
  }

  const groupRes = buildGroupCharacterPrompt({
    characters,
    individualCharacterPrompts: result.individualCharacterPrompts || [],
    style,
    includeNameTags,
  });

  result.characterReferencePrompt = groupRes.prompt;
  result.characterReferencePromptVi = groupRes.promptVi;

  return result;
}

export async function generateScenePromptsClient(params: any) {
  const customApiKey = getStoredApiKey();
  try {
    const res = await fetch('/api/generate-scene-prompts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...params, customApiKey }),
    });
    if (res.ok) {
      return await res.json();
    }
  } catch (err) {
    console.warn('Server endpoint /api/generate-scene-prompts failed, falling back to client call:', err);
  }

  const { scenes, characters, style, aspectRatio, characterReferencePrompt, environmentPrompts } = params;
  const promptText = `
### DỮ LIỆU ĐẦU VÀO
- Danh sách cảnh: ${JSON.stringify(scenes, null, 2)}
- Danh sách nhân vật: ${JSON.stringify(characters, null, 2)}
- Phong cách hình ảnh: "${style}"
- Tỉ lệ khung hình: "${aspectRatio}"
- Prompt mẫu nhân vật gộp: "${characterReferencePrompt}"
- Prompt môi trường: ${JSON.stringify(environmentPrompts, null, 2)}

### CẤU TRÚC JSON ĐẦU RA
{
  "scenePrompts": [
    {
      "sceneNumber": 1,
      "sceneTitle": "Tiêu đề cảnh",
      "location": "Địa điểm",
      "charactersPresent": ["Tên NV"],
      "initialFramePrompt": "English image prompt for Block A",
      "initialFramePromptVi": "Bản dịch tiếng Việt của Khối A...",
      "videoPrompt": "English video motion prompt for Block B...",
      "videoPromptVi": "Bản dịch tiếng Việt sát nghĩa của Khối B..."
    }
  ]
}
`;
  const res = await callGeminiJson(promptText);
  if (res && Array.isArray(res.scenePrompts) && Array.isArray(environmentPrompts)) {
    const validLocations = environmentPrompts.map((e: any) => e.location).filter(Boolean);
    if (validLocations.length > 0) {
      res.scenePrompts = res.scenePrompts.map((sp: any) => {
        if (sp.location) {
          const exactMatch = validLocations.find((loc: any) => loc === sp.location);
          if (exactMatch) {
            sp.location = exactMatch;
          } else {
            const lowerSpLoc = String(sp.location).trim().toLowerCase();
            const fuzzyMatch = validLocations.find((loc: any) => {
              const lowerLoc = String(loc).trim().toLowerCase();
              return lowerLoc === lowerSpLoc || lowerLoc.includes(lowerSpLoc) || lowerSpLoc.includes(lowerLoc);
            });
            if (fuzzyMatch) sp.location = fuzzyMatch;
          }
        }
        return sp;
      });
    }
  }
  return res;
}
