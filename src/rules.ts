import type { FixationReaderSettings } from './settings';

/** Global and note switches take priority. Pro exclusions match folder boundaries and exact tags. Tag case does not matter, as in Obsidian. */
export function enabledFor(s: FixationReaderSettings, pro: boolean, path: string, tags: string[], frontmatter: unknown): boolean {
	if (!s.enabled || (frontmatter && typeof frontmatter === 'object' && 'fixation' in frontmatter && frontmatter.fixation === false)) return false;
	if (!pro) return true;
	const normalizedPath = (typeof path === 'string' ? path : '').replace(/\\/g, '/').replace(/^\/+/, '');
	const folders = (typeof s.excludedFolders === 'string' ? s.excludedFolders : '')
		.split(/\r?\n/)
		.map((v) => v.trim().replace(/\\/g, '/').replace(/^\/+|\/+$/g, ''))
		.filter(Boolean);
	if (folders.some((folder) => normalizedPath.startsWith(`${folder}/`))) return false;
	const excluded = (typeof s.excludedTags === 'string' ? s.excludedTags : '')
		.split(/[\r\n,]+/)
		.map((v) => v.trim().replace(/^#/, '').toLowerCase())
		.filter(Boolean);
	if (excluded.length === 0 || !Array.isArray(tags)) return true;
	return !tags.some((tag) => typeof tag === 'string' && excluded.includes(tag.trim().replace(/^#/, '').toLowerCase()));
}
