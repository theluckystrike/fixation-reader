export interface WordStart { from: number; split: number; to: number }

/** UTF-16 offsets. A base letter and its combining marks stay together. */
export function wordStarts(text: string, strength: number, minimum: number): WordStart[] {
	if (!text) return [];
	const safeStrength = Number.isFinite(strength) ? Math.min(1, Math.max(0, strength)) : 0.5;
	const safeMinimum = Number.isFinite(minimum) ? Math.max(1, Math.round(minimum)) : 1;
	const result: WordStart[] = [];
	for (const match of text.matchAll(/\p{L}[\p{L}\p{M}]*/gu)) {
		if (match.index === undefined) continue;
		const word = match[0];
		const letters = Array.from(word).filter((c) => /\p{L}/u.test(c));
		if (letters.length < safeMinimum || letters.some((c) => !/[\p{Script=Latin}\p{Script=Cyrillic}\p{Script=Greek}]/u.test(c))) continue;
		const count = Math.max(1, Math.round(letters.length * safeStrength));
		const units = word.match(/\p{L}\p{M}*/gu) ?? [];
		const length = units.slice(0, count).join('').length;
		result.push({ from: match.index, split: match.index + length, to: match.index + word.length });
	}
	return result;
}
