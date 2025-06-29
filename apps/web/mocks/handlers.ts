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
})

]
