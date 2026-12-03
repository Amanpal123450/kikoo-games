import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { createKeyboardInput } from 'nayan-ui';
import { DEFAULT_GAME_SETTINGS, loadGameComponent } from 'nayan-games/services';
import { CarRacingKikooSession } from './src/kikoo.js';

const Game = loadGameComponent('car-racing');
function App() {
  const surface = useRef(null);
  const [settings, setSettings] = useState({...DEFAULT_GAME_SETTINGS, theme:'light'});
  const session = useRef(new CarRacingKikooSession());
  const latestProgress = useRef({ score: 0, distance: 0, lives: 3 });
  useEffect(() => {
    if(settings.isVisible) return;
    const element = surface.current;
    element.focus();
    const keyboard = createKeyboardInput(element, {mode:'drag', primary:()=>({x:element.clientWidth/2,y:element.clientHeight-47})});
    return () => keyboard.dispose();
  }, [settings.isVisible]);
  return <div ref={surface} tabIndex={0} style={{position:'absolute',inset:0,display:'flex',outline:'none'}}>
    <Game
      settings={{...settings,offset:0}}
      onSettingsChange={setSettings}
      onPlayingChange={playing => { if (playing) session.current.start(); }}
      onProgress={progress => { latestProgress.current = progress; session.current.progress(progress); }}
      onEndGame={result => session.current.finish({ ...latestProgress.current, ...result.additionalData, score: Number(result.score), status: result.status })}
    />
    <button onClick={()=>setSettings(s=>({...s,isVisible:true,anchor:{top:60,right:16}}))} style={{position:'absolute',top:16,right:16,zIndex:10,padding:'10px 16px',borderRadius:8}}>Settings</button>
  </div>;
}
createRoot(document.getElementById('root')).render(<App/>);
