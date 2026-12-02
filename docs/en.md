# Genie Aladdin Connect

Open, close and monitor Genie Aladdin Connect garage doors from Gladys.

## Installation

In Gladys, open **Integrations**, then the external integrations store, search for **Genie Aladdin Connect** and click **Install**. Wait for the container to start.

## Configuration

Open the **Configuration** tab and enter the email and password of your Aladdin Connect account. Use **Test the connection** to check them. The refresh interval is one minute at least. Only doors owned by your account are supported (not shared ones), and everything goes through the cloud: without internet, the doors can no longer be seen or controlled. The _API address_ field holds the cloud endpoint; keep its default value.

## Usage

Open the **Discovery** tab: each door of the account is offered as a device with three features: the door (open/close), an _open_ sensor (on as soon as the door is not fully closed) and, when the opener reports it, the backup battery level. Add them to your dashboards and scenes. The state is read every minute at most (Gladys polls once a minute); a command shows _opening_ or _closing_ at once and the next read confirms it.

## Scenes and dashboards

**Trigger** _Garage door opened or closed_: fired when a door has finished opening or closing (not on a restart, nor while it moves). Filter by door and by new state; the scene gets the variables `door` and `state`.

**Actions** _Open a garage door_ and _Close a garage door_: send the command to the chosen door and return its name and state.

**Widget** _Garage doors_: state of every door (up to four) with an open or close button. Opening asks for a confirmation.

Opening a garage door from a scene is a physical action: check who can run your scenes.

## Help

A question or a problem? Ask on the [Gladys community forum](https://community.gladysassistant.com) or open an issue on the [GitHub repository](https://github.com/gboulvin/gladys-genie-aladdin-connect/issues). Never post your password or token in an issue.
