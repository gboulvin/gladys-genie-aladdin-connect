# Genie Aladdin Connect

Abra, cierre y vigile sus puertas de garaje Genie Aladdin Connect desde Gladys.

## Instalación

En Gladys, abra **Integraciones**, luego la tienda de integraciones externas, busque **Genie Aladdin Connect** y pulse **Instalar**. Espere a que arranque el contenedor.

## Configuración

Abra la pestaña **Configuración** e introduzca el correo y la contraseña de su cuenta Aladdin Connect. **Probar la conexión** los verifica. El intervalo de actualización es de un minuto como mínimo. Solo se admiten las puertas de su propia cuenta (no las compartidas) y todo pasa por la nube: sin internet, las puertas no se ven ni se controlan. El campo _Dirección de la API_ contiene el punto de acceso de la nube; mantenga su valor por defecto.

## Uso

Abra la pestaña **Descubrimiento**: cada puerta de la cuenta se ofrece como dispositivo con tres funciones: la puerta (abrir/cerrar), un sensor _abierta_ (activo en cuanto la puerta no está totalmente cerrada) y, si el motor lo informa, el nivel de la batería de respaldo. Añádalos a sus paneles y escenas. El estado se lee como máximo una vez por minuto (Gladys consulta cada minuto); una orden muestra enseguida _abriendo_ o _cerrando_ y la siguiente lectura lo confirma.

## Escenas y paneles

**Disparador** _Puerta de garaje abierta o cerrada_: se emite cuando una puerta termina de abrirse o cerrarse (no al reiniciar ni durante el movimiento). Filtre por puerta y nuevo estado; la escena recibe las variables `door` y `state`.

**Acciones** _Abrir una puerta de garaje_ y _Cerrar una puerta de garaje_: envían la orden a la puerta elegida y devuelven su nombre y estado.

**Widget** _Puertas de garaje_: estado de cada puerta (hasta cuatro) con botón de abrir o cerrar. Abrir pide confirmación.

Abrir una puerta de garaje desde una escena es un acto físico: compruebe quién puede lanzar sus escenas.

## Ayuda

¿Una pregunta o un problema? Pregunte en el [foro de la comunidad Gladys](https://community.gladysassistant.com) o abra un issue en el [repositorio de GitHub](https://github.com/gboulvin/gladys-genie-aladdin-connect/issues). No publique nunca su contraseña o token en un issue.
