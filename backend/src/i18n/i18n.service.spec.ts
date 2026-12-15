import { Test, TestingModule } from '@nestjs/testing';
import { I18nService } from './i18n.service';

describe('I18nService', () => {
  let service: I18nService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [I18nService],
    }).compile();

    service = module.get<I18nService>(I18nService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should transliterate reported administrator Tamil names to expected English spellings', async () => {
    const cases: Array<[string, string]> = [
      ['கீதா', 'Geetha'],
      ['மதி', 'Madhi'],
      ['கோபாலகிருஷ்ணன்', 'Gopalakrishnan'],
      ['சுதா', 'Sutha'],
      ['பரதன்', 'Bharathan'],
      ['பசுபதி', 'Pasupathi'],
      ['சந்திரலேகா', 'Chandralekha'],
      ['அனிதா', 'Anitha'],
      ['சங்கீதா', 'Sangeetha'],
      ['ஆர். கீதா', 'R. Geetha'],
      ['கே. கோபாலகிருஷ்ணன்', 'K. Gopalakrishnan'],
      ['சௌந்தர்யா', 'Soundharya'],
      ['சந்துரு', 'Chandru'],
      ['கோபிநாத்', 'Gopinath'],
      ['மோகன்', 'Mohan'],
      ['கௌதம் ராஜ்', 'Gautham Raj'],
      ['புனிதா', 'Punitha'],
      ['K பாரதிராஜா', 'K Bharathiraja'],
      ['K துர்கா', 'K Durga'],
    ];

    for (const [ta, expectedEn] of cases) {
      await expect(service.transliterate(ta, 'en', 'ta')).resolves.toBe(expectedEn);
    }
  });
});
