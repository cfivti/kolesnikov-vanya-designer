'use client';
import {useEffect,useRef,type HTMLAttributes} from 'react';
import {getSvgPath} from 'figma-squircle';
/** Figma corners, smoothing 100%; dimensions and radius are real CSS pixels. */
export default function SmoothSurface({className='',children,cornerRadius=40,squareBottom=false,...props}:HTMLAttributes<HTMLDivElement>&{cornerRadius?:number;squareBottom?:boolean}){
 const ref=useRef<HTMLDivElement>(null);
 useEffect(()=>{const el=ref.current;if(!el)return;const resize=()=>{const width=el.clientWidth,height=el.clientHeight;if(width&&height)el.style.clipPath=`path('${getSvgPath({width,height,cornerRadius,cornerSmoothing:1,...(squareBottom?{bottomLeftCornerRadius:0,bottomRightCornerRadius:0}:{})})}')`};resize();const observer=new ResizeObserver(resize);observer.observe(el);return()=>observer.disconnect()},[cornerRadius,squareBottom]);
 return <div {...props} ref={ref} className={`smooth-surface ${className}`} data-corner-radius={cornerRadius} data-corner-smoothing="100" data-square-bottom={squareBottom||undefined}>{children}</div>;
}
