import { AdaptadorFiltroPersistente } from './adapters/AdaptadorFiltroPersistente'
import { AdaptadorMapaOSM } from './adapters/AdaptadorMapaOSM'
import type { IMediaUploadAdapter } from './adapters/IMediaUploadAdapter'
import { LocalCanvasMediaAdapter } from './adapters/LocalCanvasMediaAdapter'
import { MediaUploadLogDecorator } from './adapters/MediaUploadLogDecorator'
import { SupabaseStorageMediaAdapter } from './adapters/SupabaseStorageMediaAdapter'
import { OAuthProviderAdapter, type IOAuthProviderAdapter } from './adapters/OAuthProviderAdapter'
import { MotorEventosComunidad, SuscriptorAuditoriaAdmin, SuscriptorBadgeTherianfobico, SuscriptorNotificaciones } from './events/MotorEventosComunidad'
import { LocalStorageGateway } from './persistence/LocalStorageGateway'
import { RepositorioDB } from './persistence/RepositorioDB'
import { CreadorAlertaPerdido, CreadorEncuentro, CreadorSala } from './publications/CreadorPublicacion'
import { ControlAccesoLocal } from './security/ControlAccesoLocal'
import { ServicioAlertasLocal } from './services/ServicioAlertasLocal'
import { ServicioEncuentrosLocal } from './services/ServicioEncuentrosLocal'
import { ServicioNotificacionesLocal, ServicioSoporteLocal } from './services/ServicioSoporteLocal'
import { ServicioDescubrirLocal } from './services/ServicioDescubrirLocal'
import { ServicioChatLocal } from './services/ServicioChatLocal'
import { ServicioChat } from './services/ServicioChat'
import { ServicioComunidad } from './services/ServicioComunidad'
import { ServicioModeracion } from './services/ServicioModeracion'
import { ServicioPublicaciones } from './services/ServicioPublicaciones'
import type { IServicioAlertas, IServicioAuth, IServicioChat, IServicioDescubrir, IServicioEncuentros, IServicioNotificaciones, IServicioSoporte } from './supabase/contratos'
import { ServicioAlertasSupabase } from './supabase/ServicioAlertasSupabase'
import { ServicioNotificacionesSupabase, ServicioSoporteSupabase } from './supabase/ServicioSoporteSupabase'
import { ServicioDescubrirSupabase } from './supabase/ServicioDescubrirSupabase'
import { ServicioChatSupabase } from './supabase/ServicioChatSupabase'
import { ServicioEncuentrosSupabase } from './supabase/ServicioEncuentrosSupabase'
import { ServicioAuthSupabase } from './supabase/ServicioAuthSupabase'
import type { IGatewayPersistencia, IServicioComunidad, IServicioMapa } from './tipos'
import { modoSupabase } from '../supabaseClient'

export interface ContenedorServicios {
  gateway: IGatewayPersistencia
  repo: RepositorioDB
  comunidad: IServicioComunidad
  /** Alertas de perdidos: remotas (RPC de Supabase) o locales según `VITE_USE_SUPABASE`. */
  alertas: IServicioAlertas
  /** Encuentros virtuales/presenciales + RSVP: remotos (RPC de Supabase) o locales. */
  encuentros: IServicioEncuentros
  /** Salas y mensajes: remotos (RPC de Supabase) o locales. */
  salas: IServicioChat
  /** La Campana: remota (`v_notificaciones`) o local. */
  notificaciones: IServicioNotificaciones
  /** Moderación, reportes, diccionario y Modo Patita: remotos (RPC) o locales. */
  soporte: IServicioSoporte
  /** Mazo de Descubrir: remoto (`perfiles_descubrir`) o local (perfiles mock). */
  descubrir: IServicioDescubrir
  /** Autenticación real; `null` en modo local. */
  auth: IServicioAuth | null
  mapa: IServicioMapa
  media: IMediaUploadAdapter
  oauth: IOAuthProviderAdapter
}

/** Ensamblador (Dependency Injection): único lugar donde se hace `new` de piezas concretas. */
export class EnsambladorApp {
  armarServicios(): ContenedorServicios {
    const gateway = LocalStorageGateway.obtenerInstancia()
    const repo = new RepositorioDB(gateway)
    const filtro = new AdaptadorFiltroPersistente(repo)

    const motor = new MotorEventosComunidad()
    motor.suscribir(new SuscriptorNotificaciones(repo))
    motor.suscribir(new SuscriptorBadgeTherianfobico(repo))
    motor.suscribir(new SuscriptorAuditoriaAdmin(repo))

    const moderacion = new ServicioModeracion(repo, filtro, repo, motor)
    const chat = new ServicioChat(repo, motor, moderacion, new CreadorSala(), filtro)
    const publicaciones = new ServicioPublicaciones(repo, motor, filtro, moderacion, chat, new CreadorEncuentro(), new CreadorAlertaPerdido())
    const real = new ServicioComunidad(repo, publicaciones, chat, moderacion)

    const comunidad = new ControlAccesoLocal(real, repo)
    const alertas = modoSupabase ? new ServicioAlertasSupabase() : new ServicioAlertasLocal(comunidad)
    const encuentros = modoSupabase ? new ServicioEncuentrosSupabase() : new ServicioEncuentrosLocal(comunidad)
    const salas = modoSupabase ? new ServicioChatSupabase() : new ServicioChatLocal(comunidad)
    const notificaciones = modoSupabase ? new ServicioNotificacionesSupabase() : new ServicioNotificacionesLocal(comunidad)
    const soporte = modoSupabase ? new ServicioSoporteSupabase() : new ServicioSoporteLocal(comunidad)
    const descubrir = modoSupabase
      ? new ServicioDescubrirSupabase()
      : new ServicioDescubrirLocal(comunidad, (uid) => repo.mutar((d) => ({ ...d, vistos: { ...d.vistos, [uid]: [] } })))
    const auth = modoSupabase ? new ServicioAuthSupabase() : null
    // Decorator: ambos adaptadores de subida quedan envueltos con registro de tiempos/errores.
    const media: IMediaUploadAdapter = modoSupabase
      ? new MediaUploadLogDecorator(new SupabaseStorageMediaAdapter(), 'SupabaseStorageMediaAdapter')
      : new MediaUploadLogDecorator(new LocalCanvasMediaAdapter(), 'LocalCanvasMediaAdapter')

    return { gateway, repo, comunidad, alertas, encuentros, salas, notificaciones, soporte, descubrir, auth, mapa: new AdaptadorMapaOSM(), media, oauth: new OAuthProviderAdapter('u-ther') }
  }
}

export const servicios: ContenedorServicios = new EnsambladorApp().armarServicios()
