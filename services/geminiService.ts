import { GoogleGenAI } from "@google/genai";

// Initialize the client with the API key from the environment
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

/**
 * Sends an image and a prompt to Gemini to generate/edit the background.
 * Uses gemini-2.5-flash-image for efficient image editing.
 * Generates 'count' variations in parallel with distinct style instructions.
 * Accepts prompt as a single string (variations logic) or array of strings (distinct prompts logic).
 * 
 * @param isFullPrompt If true, the provided prompt(s) are used as exact instructions without wrapping in the default background replacement template.
 */
export const replaceBackground = async (
  imageBase64: string,
  backgroundDescription: string | string[],
  count: number = 1,
  isFullPrompt: boolean = false
): Promise<string[]> => {
  try {
    // Remove the data URL prefix if present to get raw base64
    const cleanBase64 = imageBase64.replace(/^data:image\/(png|jpeg|jpg|webp);base64,/, '');

    // Function to perform a single generation request with a specific prompt
    const generateSingleImage = async (specificPrompt: string): Promise<string> => {
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: {
          parts: [
            {
              inlineData: {
                mimeType: 'image/png',
                data: cleanBase64,
              },
            },
            {
              text: specificPrompt,
            },
          ],
        },
      });

      const parts = response.candidates?.[0]?.content?.parts;
      if (!parts) {
        throw new Error("No content returned");
      }

      for (const part of parts) {
        if (part.inlineData && part.inlineData.data) {
          return `data:image/png;base64,${part.inlineData.data}`;
        }
      }
      throw new Error("No image data found");
    };

    // Determine if we are using an explicit list of different prompts or variations of one prompt
    const isDistinctPrompts = Array.isArray(backgroundDescription);

    // Create an array of promises based on the requested count
    const promises = Array.from({ length: count }, (_, index) => {
      let finalPrompt = "";

      if (isDistinctPrompts) {
        // Case: Random Mixed Mode (or custom array) - Use specifically provided distinct prompts
        // Use modulo to cycle through prompts if count > prompts.length
        const basePrompt = (backgroundDescription as string[])[index % backgroundDescription.length];
        
        if (isFullPrompt) {
          finalPrompt = basePrompt;
        } else {
          // Enhanced wrapper for realism
          finalPrompt = `Change the background to ${basePrompt}. 
          CRITICAL: Preserve the main subject (product, cup, logo) EXACTLY as is.
          Style: Photorealistic, high quality, 4k. 
          Physics: Ensure the object sits naturally on the surface with realistic contact shadows and lighting.
          Avoid: Surrealism, 3D render style, floating objects, virtual effects, glitching.
          The result must look like a raw photograph taken with a professional camera.`;
        }
      } else {
        // Case: Standard Mode - Single prompt
        if (isFullPrompt) {
           finalPrompt = backgroundDescription as string;
        } else {
           finalPrompt = `Change the background to ${backgroundDescription}. 
           CRITICAL: Keep the main subject (cups, products, brand logos) 100% unchanged. 
           Output: Photorealistic real-world photography. Correct lighting and shadows. No CGI effects.`;
        }

        // If generating multiple images from ONE prompt, inject variations to prevent duplicates
        if (count > 1 && !isFullPrompt) {
          const variations = [
            "Lighting: Soft natural daylight from a window.",
            "Lighting: Warm golden hour sunlight.",
            "Camera: Shallow depth of field with bokeh background.",
            "Composition: Slightly different angle, sharp focus."
          ];
          
          const instruction = variations[index % variations.length];
          finalPrompt += ` ${instruction}`;
        }
      }

      return generateSingleImage(finalPrompt);
    });
    
    // Execute requests in parallel
    const results = await Promise.all(promises);

    return results;

  } catch (error) {
    console.error("Gemini API Error:", error);
    throw error;
  }
};