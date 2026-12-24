import { notFound } from 'next/navigation';
import { profiles } from '../registry';
import { Site } from '../../site';
export const dynamicParams = false;
export function generateStaticParams() { return Array.from(profiles.keys(),clientKey=>({clientKey})); }
async function getProfile(params) {const {clientKey}=await params; const p=profiles.get(clientKey);if(!p)notFound();return p;}
export async function generateMetadata({params}) {const p=await getProfile(params);return {title:p.name+' — '+p.focus,description:p.description,robots:{index:false,follow:false},openGraph:{title:p.name,description:p.description,locale:'ru_RU'}};}
export default async function ClientPage({params}) {const profile=await getProfile(params);return <div className="client-demo" data-client-mode={profile.mode} style={profile.palette}><Site key={profile.key} profile={profile}/></div>;}
