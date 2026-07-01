import { Test } from '@nestjs/testing';
import { PasswordService } from './password.service';

describe('PasswordService', () => {
  let service: PasswordService;

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      providers: [PasswordService],
    }).compile();

    service = module.get(PasswordService);
  });

  it('hashes and verifies passwords', async () => {
    const hash = await service.hash('Password1');
    expect(hash).not.toBe('Password1');
    await expect(service.compare('Password1', hash)).resolves.toBe(true);
    await expect(service.compare('WrongPassword1', hash)).resolves.toBe(false);
  });
});
