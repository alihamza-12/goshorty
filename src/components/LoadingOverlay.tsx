"use client";
import {useContext} from 'react';
import {StartupVisibilityContext} from './StartupVisibilityContext';
import LoadingPlaceholder from './LoadingPlaceholder';

export default function LoadingOverlay({centered=false}:{centered?:boolean}){
 const opening=useContext(StartupVisibilityContext);
 if(opening)return null;
 return <div className={`page-loading${centered?' page-loading-centered':''}`} role="status" aria-label="Loading GoShorty"><LoadingPlaceholder/></div>;
}
