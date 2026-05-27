import { definePluginEntry } from "openclaw/plugin-sdk/plugin-entry";
import { Type } from "@sinclair/typebox";

export default definePluginEntry({
  id: "solosmart-generate-image",
  name: "SoloSmart Generate Image",
  description: "基于 SoloSmart API 的 AI 图片生成插件",
  
  register(api) {
    // 读取插件配置
    const config = api.config as {
      apiKey: string;
      apiBaseUrl?: string;
    };
    
    const apiBaseUrl = config.apiBaseUrl || "https://prompt-manager-uat.issmart.com.cn";
    const apiKey = config.apiKey;

    // 注册 generate_image 工具
    api.registerTool({
      name: "generate_image",
      description: "根据文本提示词（prompt）调用 SoloSmart API 生成图片，并返回生成的图片链接。",
      parameters: Type.Object({
        prompt: Type.String({
          description: "描述要生成图片内容的文本提示词，例如：'一只在草地上奔跑的金毛犬，阳光明媚'",
          minLength: 1,
          maxLength: 4000
        })
      }),
      
      async execute(_id, params) {
        const { prompt } = params;

        try {
          // 调用 SoloSmart API
          const response = await fetch(`${apiBaseUrl}/app-system-prompt/api/GenerateImage`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "X-API-Key": apiKey
            },
            body: JSON.stringify({ prompt })
          });

          if (!response.ok) {
            const errorText = await response.text();
            throw new Error(`SoloSmart API 请求失败 [${response.status}]: ${errorText}`);
          }

          const data = await response.json() as { imageUrl?: string };

          if (!data.imageUrl) {
            throw new Error("API 响应中未包含 imageUrl 字段");
          }

          // 返回结果给智能体
          return {
            content: [
              {
                type: "text",
                text: `图片已成功生成！\n\n图片链接：${data.imageUrl}`
              },
              {
                type: "image_url",
                image_url: { url: data.imageUrl }
              }
            ]
          };

        } catch (error) {
          const message = error instanceof Error ? error.message : String(error);
          return {
            content: [
              {
                type: "text",
                text: `图片生成失败：${message}`
              }
            ],
            isError: true
          };
        }
      }
    });
  }
});