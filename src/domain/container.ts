import { AdaptadorFiltroPersistente } from './adapters/AdaptadorFiltroPersistente'
import { AdaptadorMapaOSM } from './adapters/AdaptadorMapaOSM'
import type { IMediaUploadAdapter } from './adapters/IMediaUploadAdapter'
import { LocalCanvasMediaAdapter } from './adapters/LocalCanvasMediaAdapter'
import { OAuthProviderAdapter, type IOAuthProviderAdapter } from './adapters/OAuthProviderAdapter'
import { MotorEventosComunidad, SuscriptorAuditoriaAdmin, SuscriptorBadgeTherianfobico, SuscriptorNotificaciones } from './events/MotorEventosComunidad'
import { LocalStorageGateway } from './persistence/LocalStorageGateway'
import { RepositorioDB } from './persistence/RepositorioDB'
import { CreadorAlertaPerdido, CreadorEncuentro, CreadorSala } from './publications/CreadorPublicacion'
import { ProxySeguridadComunidad } from './security/ProxySeguridadComunidad'
import { ServicioChat } from './services/ServicioChat'
import { ServicioComunidad } from './services/ServicioComunidad'
import { ServicioModeracion } from './services/ServicioModeracion'
import { ServicioPublicaciones } from './services/ServicioPublicaciones'
import type { IGatewayPersistencia, IServicioComunidad, IServicioMapa } from './tipos'

export interface ContenedorServicios {
  gateway: IGatewayPersistencia
  repo: RepositorioDB
  comunidad: IServicioComunidad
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

    return { gateway, repo, comunidad: new ProxySeguridadComunidad(real, repo), mapa: new AdaptadorMapaOSM(), media: new LocalCanvasMediaAdapter(), oauth: new OAuthProviderAdapter('u-ther') }
  }
}

export const servicios: ContenedorServicios = new EnsambladorApp().armarServicios()
