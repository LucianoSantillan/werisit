import { rest } from 'msw'

export const handlers = [
 rest.post('http://localhost:3000/api/getItems', (req, res, ctx) => {
  // Parse page and pageSize from query params (default: page=1, pageSize=5)
  const url = new URL(req.url.toString());
  const page = parseInt(url.searchParams.get('page') || '1', 10);
  const pageSize = parseInt(url.searchParams.get('pageSize') || '5', 10);

  const allItems = [
    { id: 1, name: 'Mock Item 1' },
    { id: 2, name: 'Mock Item 2' },
    { id: 3, name: 'Mock Item 3' },
    { id: 4, name: 'Mock Item 4' },
    { id: 5, name: 'Mock Item 5' },
    { id: 6, name: 'Mock Item 6' },
    { id: 7, name: 'Mock Item 7' },
    { id: 8, name: 'Mock Item 8' },
    { id: 9, name: 'Mock Item 9' },
    { id: 10, name: 'Mock Item 10' },
    { id: 11, name: 'Mock Item 11' },
    { id: 12, name: 'Mock Item 12' },
    { id: 13, name: 'Mock Item 13' },
    { id: 14, name: 'Mock Item 14' },
    { id: 15, name: 'Mock Item 15' },
  ];
  const totalPages = Math.ceil(allItems.length / pageSize);
  const start = (page - 1) * pageSize;
  const end = start + pageSize;
  const pagedItems = allItems.slice(start, end);

  return res(
    ctx.status(200),
    ctx.json({
      data: pagedItems,
      totalPages,
      page,
      pageSize,
      totalItems: allItems.length,
    })
  );
}),
rest.get('http://localhost:3000/api/getItemById/:id', (req, res, ctx) => {
  const { id } = req.params
  const mockItems = [
    { id: 1, name: 'Mock Item 1' },
    { id: 2, name: 'Mock Item 2' },
    { id: 3, name: 'Mock Item 3' },
    { id: 4, name: 'Mock Item 4' },
    { id: 5, name: 'Mock Item 5' },
    { id: 6, name: 'Mock Item 6' },
    { id: 7, name: 'Mock Item 7' },
    { id: 8, name: 'Mock Item 8' },
    { id: 9, name: 'Mock Item 9' },
    { id: 10, name: 'Mock Item 10' },
    { id: 11, name: 'Mock Item 11' },
    { id: 12, name: 'Mock Item 12' },
    { id: 13, name: 'Mock Item 13' },
    { id: 14, name: 'Mock Item 14' },
    { id: 15, name: 'Mock Item 15' },
  ];
  const item = mockItems.find(item => item.id === parseInt(id as string, 10));
  if (item) {
    return res(
      ctx.status(200),
      ctx.json(item)
    )
  } else {
    return res(
      ctx.status(404),
      ctx.json({ error: 'Item not found' })
    )
  }
}),

]
