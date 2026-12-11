# NoteNest - Test Evidence

## Step 1 - Notes API
- Notes can be created.
- Notes can be edited.
- Notes can be deleted.

## Step 2 - React Interface
- Note cards are displayed.
- Search works.
- Tag filters work.
- Pin and Unpin work.
- Pinned notes move to the top.
- Add and Edit pop-up works.
- Different note colours can be selected.
- Selected colours are saved when notes are created or edited.
- Existing notes can be given different colours.

## Step 3 - Live Sync
- New notes sync across two tabs.
- Edited notes sync across two tabs.
- Deleted notes sync across two tabs.

## Step 4 - Markdown
- Markdown preview works.
- Headings and bullet points display correctly.
- HTML safety test displays tags as normal text.

## Step 5 - Export
- Markdown file downloads successfully.
- PDF file downloads successfully.
## Backend Error Handling Tests
- Empty title rejected with status 400.
- Editing a nonexistent note returns status 404.
- First deletion returns status 200.
- Deleting the same note again returns status 404.