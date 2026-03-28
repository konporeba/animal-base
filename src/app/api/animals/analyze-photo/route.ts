import { NextRequest, NextResponse } from 'next/server';
import Anthropic from '@anthropic-ai/sdk';

interface ImageInput {
  base64: string;
  mimeType: string;
}

interface AnalysisResult {
  species: string;
  suggestedName: string;
  color: string;
  distinguishingFeatures: string;
}

const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;
type AllowedMimeType = (typeof ALLOWED_MIME_TYPES)[number];

export async function POST(request: NextRequest) {
  if (!process.env.ANTHROPIC_API_KEY) {
    return NextResponse.json(
      { error: 'Analiza zdjęć nie jest skonfigurowana (brak klucza API)' },
      { status: 503 },
    );
  }

  let body: { images: ImageInput[] };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Nieprawidłowe dane żądania' }, { status: 400 });
  }

  const { images } = body;

  if (!Array.isArray(images) || images.length === 0) {
    return NextResponse.json({ error: 'Brak zdjęć do analizy' }, { status: 400 });
  }
  if (images.length > 5) {
    return NextResponse.json({ error: 'Można przesłać maksymalnie 5 zdjęć' }, { status: 400 });
  }
  for (const img of images) {
    if (!img.base64 || !img.mimeType) {
      return NextResponse.json({ error: 'Nieprawidłowy format danych zdjęcia' }, { status: 400 });
    }
    if (!ALLOWED_MIME_TYPES.includes(img.mimeType as AllowedMimeType)) {
      return NextResponse.json(
        { error: 'Nieobsługiwany typ pliku. Akceptowane formaty: JPEG, PNG, WebP' },
        { status: 400 },
      );
    }
  }

  const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

  const imageBlocks: Anthropic.ImageBlockParam[] = images.map((img) => ({
    type: 'image',
    source: {
      type: 'base64',
      media_type: img.mimeType as AllowedMimeType,
      data: img.base64,
    },
  }));

  const photoWord = images.length === 1 ? 'to zdjęcie' : `te ${images.length} zdjęcia`;

  let responseText: string;
  try {
    const message = await client.messages.create({
      model: 'claude-sonnet-4-6',
      max_tokens: 512,
      messages: [
        {
          role: 'user',
          content: [
            ...imageBlocks,
            {
              type: 'text',
              text: `Przeanalizuj ${photoWord} zwierzęcia i zwróć dane w formacie JSON.

Zwróć TYLKO surowy JSON — bez bloków kodu, bez komentarzy, bez żadnego dodatkowego tekstu.

Format odpowiedzi:
{
  "species": "DOG" lub "CAT",
  "suggestedName": "jedno imię po polsku",
  "color": "krótki opis maści i ubarwienia sierści po polsku",
  "distinguishingFeatures": "cechy szczególne widoczne na zdjęciu po polsku, lub pusty string jeśli brak"
}

Zasady:
- species: tylko DOG (pies) lub CAT (kot); jeśli zwierzę nie jest psem ani kotem, zwróć błąd JSON: {"error": "Nierozpoznane zwierzę"}
- suggestedName: jedno imię typowo polskie lub popularne w Polsce (np. Burek, Łatka, Ruda, Mruczek, Śnieżka, Cętkus, Szarik), nawiązujące do umaszczenia lub cech charakterystycznych widocznych na zdjęciu; pierwsze słowo z wielkiej litery
- color: konkretny, zwięzły opis (np. "rudy z białą piersią", "szary pręgowany", "czarno-biały")
- distinguishingFeatures: widoczne cechy jak plamy, wzory na sierści, kształt uszu, ogon, łapy itp.`,
            },
          ],
        },
      ],
    });

    responseText =
      message.content[0].type === 'text' ? message.content[0].text.trim() : '';
  } catch (err: unknown) {
    console.error('Anthropic API error:', err);
    return NextResponse.json({ error: 'Błąd komunikacji z modelem AI' }, { status: 502 });
  }

  let parsed: AnalysisResult & { error?: string };
  try {
    parsed = JSON.parse(responseText);
  } catch {
    console.error('Failed to parse model response:', responseText);
    return NextResponse.json(
      { error: 'Nie udało się przetworzyć odpowiedzi modelu' },
      { status: 500 },
    );
  }

  if (parsed.error) {
    return NextResponse.json({ error: parsed.error }, { status: 422 });
  }

  if (!['DOG', 'CAT'].includes(parsed.species)) {
    return NextResponse.json(
      { error: 'Nie rozpoznano gatunku zwierzęcia na zdjęciu' },
      { status: 422 },
    );
  }

  const result: AnalysisResult = {
    species: parsed.species,
    suggestedName: parsed.suggestedName ?? '',
    color: parsed.color ?? '',
    distinguishingFeatures: parsed.distinguishingFeatures ?? '',
  };

  return NextResponse.json(result);
}
