#ifndef CHRONO_WEB_STORAGE_H
#define CHRONO_WEB_STORAGE_H

#include <stdbool.h>

/* Web-only adapter. Native file paths and store implementations are untouched. */
void chrono_web_storage_init(void);
bool chrono_web_storage_ready(void);
bool chrono_web_storage_flush(void);

#endif
