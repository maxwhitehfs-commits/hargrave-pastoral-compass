import { describe, it, expect } from 'vitest';
import { matchesDetentionView, nextAttendance, weekdayDate } from '@/lib/detentionRules';
describe('Detention guide rules', () => {
  it('excludes weekends from default dates', () => { expect(weekdayDate(1, new Date('2026-12-11T10:00:00Z'))).toBe('2026-12-14'); });
  it('starts today view with scheduled detentions only', () => { expect(matchesDetentionView({scheduled_date:'2026-12-09',status:'pending'},'today','2026-12-09')).toBe(true); expect(matchesDetentionView({scheduled_date:null,status:'pending'},'today','2026-12-09')).toBe(false); });
  it('shows missed detentions only once due', () => { expect(matchesDetentionView({scheduled_date:'2026-12-08',status:'not_attended'},'missed','2026-12-09')).toBe(true); expect(matchesDetentionView({scheduled_date:'2026-12-10',status:'not_attended'},'missed','2026-12-09')).toBe(false); });
  it('cycles pending, attended, not attended', () => { expect(nextAttendance('pending')).toBe('attended'); expect(nextAttendance('attended')).toBe('not_attended'); expect(nextAttendance('not_attended')).toBe('pending'); });
});
