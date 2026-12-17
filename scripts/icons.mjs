const paths={
 search:'M18 10.5A7.5 7.5 0 1 1 3 10.5a7.5 7.5 0 0 1 15 0Zm-2.2 5.3L21 21',
 compare:'M3 19V9h4v10zM10 19V4h4v15zM17 19v-7h4v7z',
 compass:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM16 8l-2.5 5.5L8 16l2.5-5.5Z',
 close:'M6 6l12 12M6 18 18 6', plus:'M5 12h14M12 5v14', arrow:'M4 12h16m-6-6 6 6-6 6',external:'M6 18 18 6M7 6h11v11',down:'m6 9 6 6 6-6',
 filter:'M3 7h3m4 0h11M3 17h11m4 0h3M10 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0Zm8 10a2 2 0 1 1-4 0 2 2 0 1 1 4 0Z',
 dou:'M15 5a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM3 20l5-9 5 9ZM15 12h7v8h-7Z',
 primary:'M12 6C8 3 5 4 2 4v14q6-1 10 2 4-3 10-2V4q-6-1-10 2v14',
 subjects:'M2 9l10-5 10 5-10 5ZM6 12v5q6 5 12 0v-5m4-3v7',
 education:'m12 2 3 7 7 .5-5.5 5 1.6 7L12 18l-6.1 3.5 1.6-7-5.5-5L9 9Z',
 support:'M12 20 4 12C-2 6 6 0 12 7c6-7 14-1 8 5Z',
 special:'M12 21v-8Q3 13 3 5q9 0 9 8 0-10 9-10 0 10-9 10Zm-5 0h10',
 leadership:'M3 20h18M4 9h16L12 3 4 9Zm2 3v5m6-5v5m6-5v5'
};
export const icon=k=>`<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[k]}"/></svg>`;
