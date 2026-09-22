import {
  CLAUDE_THUMBNAIL_MASTER_PROMPT,
  DAI_THUMBNAIL_DIRECTOR_MASTER_PROMPT_V13,
} from './claude-thumbnail-prompts';
import { DAI_THUMBNAIL_DIRECTOR_MASTER_PROMPT } from './thumbnail-director.prompt';

describe('claude thumbnail integrated prompts', () => {
  it('requires simultaneous artwork + typography in the master prompt', () => {
    expect(CLAUDE_THUMBNAIL_MASTER_PROMPT).toMatch(
      /BOTH artwork and integrated typography/i,
    );
    expect(CLAUDE_THUMBNAIL_MASTER_PROMPT).toMatch(/not a late caption/i);
    expect(CLAUDE_THUMBNAIL_MASTER_PROMPT).toMatch(/ASSET ROLE DISCIPLINE/i);
    expect(CLAUDE_THUMBNAIL_MASTER_PROMPT).toMatch(/SUPPLIED LOGO FIDELITY/i);
    expect(CLAUDE_THUMBNAIL_MASTER_PROMPT).toMatch(
      /CREATOR \/ BYLINE CONSOLIDATION/i,
    );
    expect(CLAUDE_THUMBNAIL_MASTER_PROMPT).not.toMatch(
      /The image renderer creates artwork; the compositor creates exact typography/i,
    );
  });

  it('exports the v1.3 director system prompt used by ThumbnailDirectorService', () => {
    expect(DAI_THUMBNAIL_DIRECTOR_MASTER_PROMPT).toBe(
      DAI_THUMBNAIL_DIRECTOR_MASTER_PROMPT_V13,
    );
    expect(DAI_THUMBNAIL_DIRECTOR_MASTER_PROMPT).toMatch(
      /INTEGRATED TYPOGRAPHY/i,
    );
    expect(DAI_THUMBNAIL_DIRECTOR_MASTER_PROMPT).toMatch(
      /SAME generation pass/i,
    );
    expect(DAI_THUMBNAIL_DIRECTOR_MASTER_PROMPT).toMatch(
      /schemaVersion "2\.2"/i,
    );
  });
});
