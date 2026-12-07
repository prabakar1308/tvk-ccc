import { ExecutionContext, CallHandler } from '@nestjs/common';
import { of, lastValueFrom } from 'rxjs';
import { TranslationInterceptor } from './translation.interceptor';

function createMockContext(lang: string): ExecutionContext {
  return {
    switchToHttp: () => ({
      getRequest: () => ({
        headers: {},
        query: { lang },
      }),
    }),
  } as unknown as ExecutionContext;
}

describe('TranslationInterceptor', () => {
  let interceptor: TranslationInterceptor;

  beforeEach(() => {
    interceptor = new TranslationInterceptor();
  });

  it('preserves saved Tamil name metadata when lang=en', async () => {
    const payload = {
      id: 'k-1',
      name: 'Sethakuppam',
      unionId: 'u-1',
      translations: {
        en: { name: 'Sethakuppam' },
        ta: { name: 'சீதக்குப்பம்' },
      },
      kilaiCadres: [
        {
          id: 'c-1',
          memberId: 'M-1',
          name: 'Vigneshwaran',
          level: 'KILAI',
          translations: {
            en: { name: 'Vigneshwaran' },
            ta: { name: 'விக்னேஷ்வரன்' },
          },
        },
      ],
    };

    const next: CallHandler = { handle: () => of(payload) };
    const result: any = await lastValueFrom(
      interceptor.intercept(createMockContext('en'), next),
    );

    expect(result.name).toBe('Sethakuppam');
    expect(result.tamilName).toBe('சீதக்குப்பம்');
    expect(result.nameTa).toBe('சீதக்குப்பம்');
    expect(result.translations).toBeUndefined();

    expect(result.kilaiCadres[0].name).toBe('Vigneshwaran');
    expect(result.kilaiCadres[0].nameTa).toBe('விக்னேஷ்வரன்');
    expect(result.kilaiCadres[0].tamilName).toBe('விக்னேஷ்வரன்');
    expect(result.kilaiCadres[0].translations).toBeUndefined();
  });

  it('uses saved Tamil cadre name when lang=ta instead of overwriting it', async () => {
    const payload = {
      id: 'c-1',
      memberId: 'M-1',
      name: 'Vigneshwaran',
      level: 'KILAI',
      translations: {
        en: { name: 'Vigneshwaran' },
        ta: { name: 'விக்னேஷ்வரன்' },
      },
    };

    const next: CallHandler = { handle: () => of(payload) };
    const result: any = await lastValueFrom(
      interceptor.intercept(createMockContext('ta'), next),
    );

    expect(result.name).toBe('விக்னேஷ்வரன்');
    expect(result.nameTa).toBe('விக்னேஷ்வரன்');
    expect(result.tamilName).toBe('விக்னேஷ்வரன்');
  });
});
