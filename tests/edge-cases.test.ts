import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from 'obsidian-test-mocks/obsidian';
import FixationReaderPlugin from '../src/main';
import { wordStarts } from '../src/words';
import { enabledFor } from '../src/rules';
import { clearSection, markStyle, processSection } from '../src/reading';
import { DEFAULT_SETTINGS, normalizeSettings } from '../src/settings';
import { resetPro } from '../src/pro';
import manifest from '../manifest.json';

afterEach(() => resetPro());

describe('edge-case hardening', () => {
	it('handles empty text and non-finite strength or minimum in wordStarts', () => {
		expect(wordStarts('', 0.5, 3)).toEqual([]);
		expect(wordStarts(null as unknown as string, 0.5, 3)).toEqual([]);
		const nanStrength = wordStarts('Reading', Number.NaN, 3);
		expect(nanStrength).toHaveLength(1);
		expect(nanStrength[0]!.split).toBeGreaterThan(nanStrength[0]!.from);
		const nanMinimum = wordStarts('go fast', 0.5, Number.NaN);
		expect(nanMinimum).toHaveLength(2);
		const negBounds = wordStarts('Reading', -5, -2);
		expect(negBounds).toHaveLength(1);
		expect(negBounds[0]!.split).toBe(1);
	});

	it('normalizes Windows paths, leading slashes, and CRLF in rules', () => {
		const s = {
			...DEFAULT_SETTINGS,
			excludedFolders: 'Archive\\Projects\r\n/Templates/\r\n',
			excludedTags: '#Draft\r\n, skip , \r\n',
		};
		expect(enabledFor(s, true, 'Archive\\Projects\\note.md', [], null)).toBe(false);
		expect(enabledFor(s, true, '/Templates/daily.md', [], null)).toBe(false);
		expect(enabledFor(s, true, 'Archive/Other/note.md', [], null)).toBe(true);
		expect(enabledFor(s, true, 'a.md', ['DRAFT'], null)).toBe(false);
		expect(enabledFor(s, true, 'a.md', ['#skip'], null)).toBe(false);
		expect(enabledFor(s, true, 'a.md', null as unknown as string[], null)).toBe(true);
	});

	it('normalizes CRLF, Windows separators, root markers, and trimmed colors in settings', () => {
		const normalized = normalizeSettings({
			excludedFolders: 'Archive\\Sub\r\n/\r\n.\r\nNotes/',
			excludedTags: 'alpha\r\nbeta\rgamma',
			color: '  #527a99  ',
		});
		expect(normalized.excludedFolders).toBe('Archive/Sub\n\n\nNotes');
		expect(normalized.excludedTags).toBe('alpha\nbeta\ngamma');
		expect(normalized.color).toBe('#527a99');
	});

	it('guards non-finite style values and null DOM sections', () => {
		const bad = { ...DEFAULT_SETTINGS, weight: Number.NaN, endingOpacity: Number.POSITIVE_INFINITY };
		expect(markStyle(bad, true, false)).toBe('--fx-weight:700;--fx-color:inherit');
		expect(markStyle(bad, true, true)).toBe('--fx-ending-opacity:1');
		expect(() => clearSection(null as unknown as HTMLElement)).not.toThrow();
		expect(() => processSection(null as unknown as HTMLElement, DEFAULT_SETTINGS, true, false)).not.toThrow();
	});

	it('stops refreshViews and onMetadataChanged after onunload', () => {
		const app = App.createConfigured__({ files: { 'a.md': 'Reading is fast' } });
		const plugin = new FixationReaderPlugin(app as never, manifest as never);
		const updateOptions = vi.spyOn(app.workspace, 'updateOptions');
		plugin.onunload();
		expect(plugin.isUnloaded()).toBe(true);
		plugin.refreshViews();
		plugin.onMetadataChanged('a.md');
		expect(updateOptions).not.toHaveBeenCalled();
	});
});
