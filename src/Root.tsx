import React from 'react';
import {Composition} from 'remotion';
import {Main, Poster} from './Main';
import cues from './cues.json';
export const Root:React.FC=()=> (<>
  <Composition id="Main" component={Main} durationInFrames={Math.round(cues.dur*cues.fps)} fps={cues.fps} width={1080} height={1920}/>
  <Composition id="Poster" component={Poster} durationInFrames={1} fps={30} width={1080} height={1920}/>
</>);
