import './globals.css'
export const metadata={title:'AIC AutoTech • Oficina',description:'Frota, mapas elétricos e diagnósticos',manifest:'/manifest.webmanifest',icons:{icon:'/favicon.svg',apple:{url:'/autotech-app-v2-180.png',sizes:'180x180',type:'image/png'}},appleWebApp:{capable:true,title:"AutoTech"}}
export const viewport={width:'device-width',initialScale:1,themeColor:'#0e1013',viewportFit:'cover'}
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="pt-BR"><body>{children}</body></html>}
