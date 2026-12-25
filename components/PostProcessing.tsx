import { EffectComposer, Bloom, Noise, Vignette } from '@react-three/postprocessing'

export default function PostProcessing({ compact, reading }: { compact: boolean; reading: boolean }) {
  return (
    <EffectComposer enableNormalPass={false} multisampling={compact ? 0 : 2}>
      <Bloom luminanceThreshold={0.8} intensity={reading ? 0.77 : 1.2} levels={compact ? 6 : 9} mipmapBlur />
      <Noise opacity={0.02} />
      <Vignette eskil={false} offset={0.1} darkness={reading ? 0.35 : 1.1} />
    </EffectComposer>
  )
}
