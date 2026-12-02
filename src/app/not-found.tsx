import Link from 'next/link';
import { Button } from '@/components/ui/button';

/** Página 404. */
export default function NotFound() {
  return (
    <div className="mx-auto mt-24 max-w-md p-4 text-center">
      <p className="text-5xl font-bold text-primary">404</p>
      <h1 className="mt-2 text-xl font-bold">No encontramos lo que buscas</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        La página o el registro no existe, o no tienes permiso para verlo.
          screen mode id:i:2
          desktopwidth:i:1366
          desktopheight:i:768
          session bpp:i:32
          winposstr:s:0,3,0,0,800,600
          compression:i:1
          keyboardhook:i:2
          audiocapturemode:i:0
          videoplaybackmode:i:1
          connection type:i:2
          displayconnectionbar:i:1
          username:s:abx\produccion
          disable wallpaper:i:1
          allow font smoothing:i:0
          allow desktop composition:i:0
          disable full window drag:i:1
          disable menu anims:i:1
          disable themes:i:0
          disable cursor setting:i:0
          bitmapcachepersistenable:i:1
          full address:s:122.4.11.194
          audiomode:i:0
          redirectprinters:i:1
          redirectcomports:i:0
          redirectsmartcards:i:1
          redirectclipboard:i:1
          redirectposdevices:i:0
          redirectdirectx:i:1
          drivestoredirect:s:*
          autoreconnection enabled:i:1
          authentication level:i:2
          prompt for credentials:i:1
          negotiate security layer:i:1
          remoteapplicationmode:i:0
          alternate shell:s:f:\produccion\masimple.exe
          shell working directory:s:
          gatewayhostname:s:
          gatewayusagemethod:i:4
          gatewaycredentialssource:i:4
          gatewayprofileusagemethod:i:0
          promptcredentialonce:i:1
          use redirection server name:i:0
          use multimon:i:0
          networkautodetect:i:1
          bandwidthautodetect:i:1
          enableworkspacereconnect:i:0
          rdgiskdcproxy:i:0
          kdcproxyname:s:
          gatewaybrokeringtype:i:0
      </p>
      <Button asChild className="mt-6">
        <Link href="/dashboard">Ir al inicio</Link>
      </Button>
    </div>
  );
}
