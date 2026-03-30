import app from './app.js'

const PORT = process.env.PORT || 3001
app.listen(PORT, () => {
  console.log(`生死簿后端已启动：http://localhost:${PORT}`)
})
