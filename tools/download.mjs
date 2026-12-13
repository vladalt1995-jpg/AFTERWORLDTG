import { mkdirSync, existsSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
mkdirSync('.work', { recursive: true })
const fetchAsset = (path, file) => {
  if (existsSync('.work/' + file)) return
  console.log(file)
  execFileSync(
    'curl',
    ['-fsSL', '--retry', '2', 'https://dl.polyhaven.org/file/ph-assets/' + path, '-o', '.work/' + file],
    { stdio: 'inherit' },
  )
}
for (const [source, alias] of Object.entries({
  aerial_asphalt_01: 'road',
  brown_mud_leaves_01: 'soil',
  rusty_metal_02: 'rust',
  weathered_brown_planks: 'plank',
  concrete_wall_004: 'wall',
})) {
  for (const map of ['diff', 'nor_gl']) {
    fetchAsset(
      'Textures/jpg/1k/' + source + '/' + source + '_' + map + '_1k.jpg',
      alias + (map === 'diff' ? '' : '-n') + '.jpg',
    )
  }
}
for (const map of ['twig_diff', 'twig_alpha', 'bark_diff'])
  fetchAsset('Models/jpg/1k/pine_tree_01/pine_tree_01_' + map + '_1k.jpg', map + '.jpg')
fetchAsset('HDRIs/hdr/2k/evening_road_01_puresky_2k.hdr', 'sky.hdr')
