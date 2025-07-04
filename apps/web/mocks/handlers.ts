import { rest } from 'msw'

export const handlers = [
 rest.post('http://localhost:3000/api/getItems', (req, res, ctx) => {
  return res(
    ctx.status(200),
    ctx.json({
      data: [{ id: 1, name: 'Mock Item 1' }, { id: 2, name: 'Mock Item 2' }],
      totalPages: 1,
    })
  )
}),
rest.get('http://localhost:3000/api/getItemById/:id', (req, res, ctx) => {
  const { id } = req.params
  return res(
    ctx.status(200),
    ctx.json({
      id: parseInt(id as string, 10),
      name: `Mock Item ${id}`,
      images: [],
      tags: [],
      boxId: 1,
      color: '#FFFFFF',
    })
  )
}),

]
