const versions=typeof __IMAGE_VERSIONS__==='undefined'?{}:__IMAGE_VERSIONS__

export function assetUrl(path) {
  const version=versions[path]
  return version?`${path}?v=${version}`:path
}
