import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { createHash } from 'node:crypto'
import { readdirSync, readFileSync } from 'node:fs'

// As imagens em public mantêm seus caminhos para os testes e as ferramentas
// locais. No build cada URL só muda quando o conteúdo daquela imagem muda.
function versions() {
  const result={}
  for(const dir of ['materials','vistas']) {
    for(const name of readdirSync(`public/${dir}`)) {
      if(!name.endsWith('.webp')) continue
      const path=`/${dir}/${name}`
      result[path]=createHash('sha256').update(readFileSync(`public${path}`)).digest('hex').slice(0,16)
    }
  }
  return result
}

export default defineConfig(({command})=>({
  plugins: [react()],
  define: { __IMAGE_VERSIONS__: JSON.stringify(command==='build'?versions():{}) },
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name:'three', test:/node_modules[\\/]three[\\/]/ },
            { name:'react', test:/node_modules[\\/](react|react-dom|scheduler)[\\/]/ },
          ],
        },
      },
    },
  },
  server: { fs: { deny: ['.env', '.env.*', '*.{crt,pem}', '**/.git/**', '**/referencias/**'] } },
}))
